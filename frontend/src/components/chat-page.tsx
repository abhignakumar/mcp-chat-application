import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import { useEffect, useState } from "react"
import axios from "axios"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"
import { useParams } from "react-router-dom"
import { useNavigate } from "react-router-dom"
import { Button } from "./ui/button"
import Markdown from "react-markdown"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"

interface Message {
    role?: string
    parts?: any[]
}

export default function ChatPage() {
    const [messages, setMessages] = useState<Message[]>([])
    const [loading, setLoading] = useState(false)
    const chatId = useParams().chatId
    const navigate = useNavigate()
    const [prompt, setPrompt] = useState("")
    const [mcpServers, setMcpServers] = useState<string[]>([])

    useEffect(() => {
        const fetchMessages = async () => {
            setLoading(true)
            try {
                const response = await axios.get(`http://localhost:3000/chat/${chatId}`, {
                    headers: {
                        "username": localStorage.getItem("userName")
                    }
                })
                console.log(response.data)
                setMessages(response.data.messages)
            } catch (e) {
                toast.error("Failed to get messages")
                console.log(e)
            } finally {
                setLoading(false)
            }
        }
        if (!localStorage.getItem("userName")) {
            navigate("/")
            return
        }
        fetchMessages()
    }, [])

    const handleSend = async () => {
        setLoading(true)
        try {
            const response = await axios.post(`http://localhost:3000/chat/${chatId}`, {
                prompt,
                mcpServers
            }, {
                headers: {
                    "username": localStorage.getItem("userName")
                }
            })
            setMessages(response.data.messages)
            setPrompt("")
        } catch (e) {
            toast.error("Failed to send message")
            console.log(e)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="bg-gray-300 w-full flex justify-center py-5 h-screen">
            <div className="w-3/4 space-y-3">
                <ScrollArea className="h-[calc(100vh-150px)] w-full">
                    <div className="p-2 bg-gray-200 rounded-lg">
                        {
                            messages.map((message, index) => (
                                <div className={cn("p-1 flex", message.role === "user" ? "justify-end" : "justify-start")} key={index}>
                                    <div className="w-3/4 bg-gray-100 p-2 rounded-lg">
                                        <div className="text-xs text-gray-500 font-bold">{message.role === "user" ? "You" : "Assistant"}</div>
                                        <div>
                                            {message.parts?.[0].text && <Markdown>{message.parts?.[0].text}</Markdown>}
                                            {message.parts?.[0].functionCall && <FunctionCall functionCall={message.parts?.[0].functionCall} />}
                                            {message.parts?.[0].functionResponse && <FunctionResponse functionResponse={message.parts?.[0].functionResponse} />}
                                        </div>
                                    </div>
                                </div>
                            ))
                        }
                    </div>
                </ScrollArea>
                <div className="flex gap-x-2 items-center">
                    <div className="font-bold text-sm">Supported MCP Servers</div>
                    <div className="flex gap-x-2">
                        <Checkbox className="bg-gray-200" id="github" checked={mcpServers.includes("github")} onCheckedChange={(checked) => {
                            if (checked) {
                                setMcpServers([...mcpServers, "github"])
                            } else {
                                setMcpServers(mcpServers.filter((server) => server !== "github"))
                            }
                        }} />
                        <Label htmlFor="github">GitHub</Label>
                    </div>
                    <div className="flex gap-x-2">
                        <Checkbox className="bg-gray-200" id="time" checked={mcpServers.includes("time")} onCheckedChange={(checked) => {
                            if (checked) {
                                setMcpServers([...mcpServers, "time"])
                            } else {
                                setMcpServers(mcpServers.filter((server) => server !== "time"))
                            }
                        }} />
                        <Label htmlFor="time">Time</Label>
                    </div>
                </div>
                <div className="flex gap-x-2 h-16 items-center">
                    <Textarea className="bg-gray-200" placeholder="Ask a question..." disabled={loading} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
                    <Button onClick={handleSend} disabled={loading}>{loading ? <Loader2 className="animate-spin" /> : "Send"}</Button>
                </div>
            </div>
        </div>
    )
}

function FunctionCall({ functionCall }: { functionCall: any }) {
    return (
        <div className="bg-orange-100 p-1 rounded-lg">
            <div className="text-xs text-gray-500 font-bold">Tool Call</div>
            <div>Name: {functionCall.name}</div>
            <div>Args: {JSON.stringify(functionCall.args)}</div>
        </div>
    )
}

function FunctionResponse({ functionResponse }: { functionResponse: any }) {
    return (
        <div className="bg-green-100 p-1 rounded-lg">
            <div className="text-xs text-gray-500 font-bold">Tool Response</div>
            <div>Name: {functionResponse.name}</div>
            <div className="w-full">Response: {JSON.stringify(functionResponse.response)}</div>
        </div>
    )
}

