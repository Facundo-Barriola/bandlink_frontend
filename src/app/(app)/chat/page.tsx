'use client'

import { useAuth } from '@/hooks/useAuth'
import { AppNavbar } from '@/components/AppNavbar'
import { ChatSidebar, BRAND } from '@/components/chat/ChatSidebar'
import { MessageSquare } from 'lucide-react'

/**
 * Bandeja de mensajes. En escritorio: lista a la izquierda + panel vacío.
 * En mobile se ve solo la lista (al elegir un chat se navega a /chat/[id]).
 */
export default function ChatPage() {
  const { user } = useAuth()

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      <AppNavbar />
      <div className="flex-1 min-h-0 w-full max-w-6xl mx-auto md:px-4 md:py-4">
        <div className="h-full flex md:rounded-2xl md:shadow-sm overflow-hidden bg-white">
          <div className="w-full md:w-[340px] md:border-r border-gray-100 shrink-0 min-h-0">
            <ChatSidebar currentUserId={user?.userId ?? ''} />
          </div>

          <div className="hidden md:flex flex-1 flex-col items-center justify-center text-center bg-gray-50 px-6">
            <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: `${BRAND}1A` }}>
              <MessageSquare size={28} style={{ color: BRAND }} />
            </div>
            <p className="text-base font-semibold text-gray-800">Tus mensajes</p>
            <p className="text-sm text-gray-500 mt-1 max-w-xs">
              Elegí una conversación de la izquierda o empezá una nueva con alguna de tus conexiones.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
