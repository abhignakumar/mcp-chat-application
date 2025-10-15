import express from "express"
import "dotenv/config"
import { v4 as uuidv4 } from "uuid"
import { GoogleGenAI } from "@google/genai";
import { MCPClient } from "./mcp-client";
import cors from "cors"

const app = express()
const PORT = process.env.PORT || 3000

interface Message {
    role?: string
    parts?: any
}

interface Chat {
    id: string
    messages: Message[]
}

const SUPPORTED_MCP_SERVERS: Record<string, any> = {
    "github": {
        type: "remote",
        url: "https://api.githubcopilot.com/mcp/",
    },
    "time": {
        type: "local",
        command: "uvx",
        args: ["mcp-server-time"]
    }
}
let users: string[] = []
let chats: Record<string, Chat[]> = {}
let accessTokens: Record<string, Record<string, string>> = {}

const ai = new GoogleGenAI({});

app.use(express.json())
app.use(cors())

app.get("/createOrGetUser", (req, res) => {
    const userName = req.headers["username"] as string | undefined
    if (!userName)
        return res.status(400).send("User name is required")
    if (!users.includes(userName)) {
        users.push(userName)
        chats[userName] = []
        accessTokens[userName] = {}
    }
    res.json({ chatIds: chats[userName].map((chat) => chat.id) })
})

app.post("/saveAccessTokens", (req, res) => {
    const userName = req.headers["username"] as string | undefined
    if (!userName)
        return res.status(400).send("User name is required")
    if (!users.includes(userName))
        return res.status(400).send("User name does not exist")
    const tempAccessTokens = req.body.accessTokens
    Object.keys(tempAccessTokens).forEach((mcpServer) => {
        accessTokens[userName][mcpServer] = tempAccessTokens[mcpServer]
    })
    console.log(JSON.stringify(accessTokens, null, 2))
    res.json({ message: "Access tokens saved successfully" })
})

app.post("/chat/new", (req, res) => {
    const userName = req.headers["username"] as string | undefined
    if (!userName)
        return res.status(400).send("User name is required")
    if (!users.includes(userName))
        return res.status(400).send("User name does not exist")
    const chatId = uuidv4()
    chats[userName].push({ id: chatId, messages: [] })
    res.json({ chatId })
})

app.get("/chat/:chatId", async (req, res) => {
    const userName = req.headers["username"] as string | undefined
    if (!userName)
        return res.status(400).send("User name is required")
    if (!users.includes(userName))
        return res.status(400).send("User name does not exist")
    const chatId = req.params.chatId
    const chat = chats[userName].find((chat) => chat.id === chatId)
    if (!chat)
        return res.status(400).send("Chat not found")
    res.json({ messages: chat.messages })
})

app.post("/chat/:chatId", async (req, res) => {
    const userName = req.headers["username"] as string | undefined
    if (!userName)
        return res.status(400).send("User name is required")
    if (!users.includes(userName))
        return res.status(400).send("User name does not exist")
    const chatId = req.params.chatId
    const prompt: string = req.body.prompt
    const mcpServers: string[] = req.body.mcpServers
    const chat = chats[userName].find((chat) => chat.id === chatId)
    if (!chat)
        return res.status(400).send("Chat not found")
    const mcpServerMapper: Record<string, MCPClient> = {}
    for (const mcpServer of mcpServers) {
        const client = new MCPClient();
        if (SUPPORTED_MCP_SERVERS[mcpServer].type === "local") {
            await client.connectToLocalServer(SUPPORTED_MCP_SERVERS[mcpServer].command, SUPPORTED_MCP_SERVERS[mcpServer].args);
        } else {
            await client.connectToServer(SUPPORTED_MCP_SERVERS[mcpServer].url, mcpServer in accessTokens[userName] ? accessTokens[userName][mcpServer] : undefined);
        }
        mcpServerMapper[mcpServer] = client
    }
    chat.messages.push({ role: "user", parts: [{ text: prompt }] })
    var response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: chat.messages,
        config: Object.values(mcpServerMapper).length > 0 ? {
            tools: [
                {
                    functionDeclarations: Object.values(mcpServerMapper).map((client) => client.getMCPTools()).flat()
                }
            ]
        } : undefined
    });
    const responseContent = response.candidates && response.candidates[0].content
    if (responseContent)
        chat.messages.push(responseContent)

    while (response.functionCalls && response.functionCalls.length > 0) {
        chat.messages.push({ role: "user", parts: [] })
        for (const functionCall of response.functionCalls) {
            if (functionCall.name && functionCall.args) {
                const client = Object.values(mcpServerMapper).find((client) => client.getMCPTools().find((tool) => tool.name === functionCall.name))
                if (!client)
                    return res.status(400).send("MCP server not found")
                const result = await client.callTool(functionCall.name, functionCall.args)
                chat.messages[chat.messages.length - 1].parts.push({ functionResponse: { id: functionCall.id, name: functionCall.name, response: { result: result.content } } })
            }
        }

        response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: chat.messages,
            config: Object.values(mcpServerMapper).length > 0 ? {
                tools: [
                    {
                        functionDeclarations: Object.values(mcpServerMapper).map((client) => client.getMCPTools()).flat()
                    }
                ]
            } : undefined
        });
        const responseContent = response.candidates && response.candidates[0].content
        if (responseContent)
            chat.messages.push(responseContent)
    }

    for (const client of Object.values(mcpServerMapper)) {
        await client.disconnect();
    }
    console.log(JSON.stringify(chats, null, 2));
    res.json({ messages: chat.messages })
})

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT} ...`)
})