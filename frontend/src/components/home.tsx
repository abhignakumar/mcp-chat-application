import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useEffect } from "react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { useState } from "react"
import axios from "axios"
import { toast } from "sonner"
import { useNavigate } from "react-router-dom"
import { Loader2 } from "lucide-react"

export default function Home() {

    const [open, setOpen] = useState(localStorage.getItem("userName") ? false : true)
    const [userName, setUserName] = useState(localStorage.getItem("userName") || "")
    const [loading, setLoading] = useState(false)
    const navigate = useNavigate()

    useEffect(() => {
        if (!localStorage.getItem("userName"))
            setOpen(true)
    }, [open])

    const handleCreateUser = async () => {
        setLoading(true)
        try {
            await axios.get("http://localhost:3000/createOrGetUser", {
                headers: {
                    "username": userName
                }
            })
            localStorage.setItem("userName", userName)
            setOpen(false)
            toast.success("User created successfully")
            return
        } catch (e) {
            toast.error("Failed to create/get user")
            console.log(e)
        } finally {
            setLoading(false)
        }
    }

    const handleCreateChat = async () => {
        setLoading(true)
        try {
            const response = await axios.post("http://localhost:3000/chat/new", {}, {
                headers: {
                    "username": userName
                }
            })
            navigate(`/chat/${response.data.chatId}`)
            return
        } catch (e) {
            toast.error("Failed to create chat")
            console.log(e)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="flex justify-center items-center min-h-screen w-full bg-gray-300">
            <Button className="w-64" onClick={handleCreateChat} disabled={loading}>{loading ? <Loader2 className="animate-spin" /> : "Create a new Chat"}</Button>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Enter a User Name</DialogTitle>
                        <DialogDescription>
                            Please enter any user name.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="username">User Name</Label>
                        <Input id="username" placeholder="e.g. john" onChange={(e) => setUserName(e.target.value)} />
                    </div>
                    <DialogFooter>
                        <Button onClick={handleCreateUser} disabled={loading}>{loading ? <Loader2 className="animate-spin" /> : "Create User"}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}