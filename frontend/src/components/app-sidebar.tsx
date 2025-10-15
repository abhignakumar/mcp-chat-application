import { KeyRound, Loader2, MessageCircle, Plus } from "lucide-react"
import { MCPIcon } from "./mcp-icon"
import axios from "axios"
import { toast } from "sonner"
import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarTrigger,
} from "@/components/ui/sidebar"
import { useSidebar } from "@/components/ui/sidebar"
import { useEffect, useState } from "react"
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "./ui/button"
import { Textarea } from "./ui/textarea"

export function AppSidebar() {
    const sidebar = useSidebar()
    const [userName] = useState(localStorage.getItem("userName"))
    const [chats, setChats] = useState<string[]>([])
    const [loading, setLoading] = useState(false)
    const [accessTokensJsonString, setAccessTokensJsonString] = useState<string | null>(null)
    const [open, setOpen] = useState(false)

    useEffect(() => {
        const fetchChats = async () => {
            setLoading(true)
            try {
                const response = await axios.get("http://localhost:3000/createOrGetUser", {
                    headers: {
                        "username": userName
                    }
                })
                setChats(response.data.chatIds)
                return
            } catch (e) {
                toast.error("Failed to get chats")
                console.log(e)
            } finally {
                setLoading(false)
            }
        }

        if (localStorage.getItem("userName")) {
            fetchChats()
        }
    }, [])

    const handleSaveAccessTokens = async () => {
        if (!accessTokensJsonString) {
            toast.error("Access tokens cannot be empty")
            return
        }
        setLoading(true)
        try {
            await axios.post("http://localhost:3000/saveAccessTokens", {
                accessTokens: JSON.parse(accessTokensJsonString)
            }, {
                headers: {
                    "username": userName
                }
            })
            setOpen(false)
            toast.success("Access tokens saved successfully")
            return
        } catch (e) {
            toast.error("Failed to save access tokens")
            console.log(e)
        } finally {
            setLoading(false)
        }
    }

    return (
        <Sidebar variant="floating" collapsible="icon" className="bg-gray-300">
            <SidebarContent>
                <SidebarHeader>
                    <SidebarMenu>
                        <SidebarMenuItem className="flex justify-between">
                            {sidebar.open && <div className="p-1"><MCPIcon /></div>}
                            <SidebarTrigger />
                        </SidebarMenuItem>
                    </SidebarMenu>
                    <SidebarMenu>
                        <SidebarMenuItem>
                            <SidebarMenuButton asChild>
                                <a href="#">
                                    <Plus />
                                    <span>New Chat</span>
                                </a>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    </SidebarMenu>
                    <SidebarMenu>
                        <SidebarMenuItem>
                            <Dialog open={open} onOpenChange={setOpen}>
                                <DialogTrigger asChild>
                                    <SidebarMenuButton className="cursor-pointer">
                                        <KeyRound />
                                        <span>Access Token</span>
                                    </SidebarMenuButton>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Enter Access Tokens</DialogTitle>
                                        <DialogDescription>
                                            Enter your access tokens/API keys for all the MCP servers you want to use.
                                        </DialogDescription>
                                    </DialogHeader>
                                    <div>
                                        <Textarea className="h-60" value={accessTokensJsonString || undefined} onChange={(e) => setAccessTokensJsonString(e.target.value)} placeholder={JSON.stringify({
                                            "github": "your-github-token",

                                        }, null, 2)} />
                                    </div>
                                    <DialogFooter>
                                        <DialogClose asChild>
                                            <Button variant="outline">Cancel</Button>
                                        </DialogClose>
                                        <Button onClick={handleSaveAccessTokens} disabled={loading}>Save changes</Button>
                                    </DialogFooter>
                                </DialogContent>
                            </Dialog>
                        </SidebarMenuItem>
                    </SidebarMenu>
                </SidebarHeader>
                <SidebarGroup>
                    <SidebarGroupLabel>Chats</SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu>
                            {loading ? <SidebarMenuItem className="flex justify-center items-center"><Loader2 className="animate-spin" /></SidebarMenuItem> : chats.map((chatId) => (
                                <SidebarMenuItem key={chatId}>
                                    <SidebarMenuButton asChild>
                                        <a href={`/chat/${chatId}`}>
                                            <MessageCircle />
                                            <span>{chatId}</span>
                                        </a>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ))}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>
        </Sidebar>
    )
}