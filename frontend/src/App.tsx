import './App.css'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Home from './components/home'
import { SidebarProvider } from './components/ui/sidebar'
import { AppSidebar } from './components/app-sidebar'
import ChatPage from './components/chat-page'
import { Toaster } from './components/ui/sonner'

function App() {
  return (
    <BrowserRouter>
      <SidebarProvider>
        <AppSidebar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/chat/:chatId" element={<ChatPage />} />
        </Routes>
        <Toaster />
      </SidebarProvider>
    </BrowserRouter>
  )
}

export default App
