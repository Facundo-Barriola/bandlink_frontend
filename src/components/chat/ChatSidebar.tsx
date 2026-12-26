'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { chatApi } from '@/lib/api/chat'
import { socialApi } from '@/lib/api/social'
import type { Conversation } from '@/types/chat'
import type { Friend } from '@/types/social'
import { MessageSquare, PenSquare, Search, X, Loader2, Users } from 'lucide-react'
import { UserAvatar } from '@/components/ui/user-avatar'
import { formatBookingDate, formatBookingTime } from '@/lib/booking-format'

export const BRAND = '#65558F'

// ── Helpers ───────────────────────────────────────────────────────────────────

export function formatChatTime(dateStr: string | null): string {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  const now = new Date()
  const days = Math.floor((now.getTime() - d.getTime()) / 86400000)
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
  }
  if (days < 7) return d.toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', '')
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })
}

export function getConversationName(conv: Conversation, currentUserId: string): string {
  const other = conv.members.find((m) => m.user_id !== currentUserId)
  if (conv.conversation_type === 'direct') return other?.display_name || other?.username || 'Usuario'
  if (conv.conversation_type === 'band') return conv.band?.name ?? 'Chat de banda'
  if (conv.conversation_type === 'booking') {
    const otherIsStudio = !!conv.booking && other?.user_id === conv.booking.studio_owner_user_id
    const name = otherIsStudio ? conv.booking?.studio_name : other?.display_name || other?.username
    return `Reserva · ${name || 'Estudio'}`
  }
  return 'Conversación'
}

export function getConversationSubtitle(conv: Conversation, currentUserId: string): string {
  if (conv.conversation_type === 'direct') {
    const other = conv.members.find((m) => m.user_id !== currentUserId)
    return other?.username ? `@${other.username}` : 'Mensaje directo'
  }
  if (conv.conversation_type === 'band') return `${conv.members.length + 1} integrantes`
  if (conv.booking) return `${conv.booking.room_name} · ${formatBookingDate(conv.booking.starts_at)} ${formatBookingTime(conv.booking.starts_at)}`
  return 'Chat de reserva'
}

export function getInitials(name: string): string {
  return name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?'
}

/** Banda: ícono grupal. Directo/reserva: foto (o inicial) del otro participante. */
export function ConversationAvatar({
  conv,
  name,
  size = 44,
  currentUserId,
  fallbackUserId,
}: {
  conv?: Conversation
  name: string
  size?: number
  currentUserId?: string
  /** Para cuando todavía no cargó la conversación (ej. sale de los mensajes). */
  fallbackUserId?: string
}) {
  if (conv?.conversation_type === 'band') {
    return (
      <div
        className="rounded-full flex items-center justify-center shrink-0 text-white"
        style={{ backgroundColor: BRAND, width: size, height: size }}
      >
        <Users size={size * 0.45} />
      </div>
    )
  }
  const otherId = conv?.members.find((m) => m.user_id !== currentUserId)?.user_id ?? fallbackUserId
  // En chats de reserva el nombre empieza con "Reserva ·": la inicial va del otro participante
  const initialsFrom = name.replace(/^Reserva · /, '')
  return <UserAvatar userId={otherId} name={initialsFrom} size={size} />
}

// ── ConversationItem ──────────────────────────────────────────────────────────

function ConversationItem({
  conv,
  currentUserId,
  active,
  onClick,
}: {
  conv: Conversation
  currentUserId: string
  active: boolean
  onClick: () => void
}) {
  const name = getConversationName(conv, currentUserId)
  const lastMsg = conv.last_message
  const isOwn = lastMsg?.sender_user_id === currentUserId
  const hasUnread = conv.unread_count > 0 && !active

  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-colors text-left ${
        active ? 'bg-[#65558F1A]' : 'hover:bg-gray-50'
      }`}
    >
      <ConversationAvatar conv={conv} name={name} currentUserId={currentUserId} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className={`text-sm truncate ${hasUnread || active ? 'font-semibold text-gray-900' : 'font-medium text-gray-700'}`}>
            {name}
          </span>
          <span className={`text-[11px] shrink-0 ${hasUnread ? 'font-semibold text-[#65558F]' : 'text-gray-400'}`}>
            {formatChatTime(lastMsg?.created_at ?? conv.updated_at)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 mt-0.5">
          <p className={`text-xs truncate ${hasUnread ? 'text-gray-900 font-medium' : 'text-gray-500'}`}>
            {isOwn && lastMsg ? <span className="text-gray-400">Vos: </span> : null}
            {lastMsg?.body ?? 'Sin mensajes'}
          </p>
          {hasUnread && (
            <span
              className="shrink-0 min-w-[18px] h-[18px] rounded-full flex items-center justify-center text-white text-[10px] font-bold px-1"
              style={{ backgroundColor: BRAND }}
            >
              {conv.unread_count > 99 ? '99+' : conv.unread_count}
            </span>
          )}
        </div>
      </div>
    </button>
  )
}

// ── NewConversationModal ──────────────────────────────────────────────────────

function NewConversationModal({
  onClose,
  onNavigate,
}: {
  onClose: () => void
  onNavigate: (convId: string) => void
}) {
  const [search, setSearch] = useState('')
  const [startingId, setStartingId] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const { data: friends = [], isLoading } = useQuery({
    queryKey: ['social', 'friends'],
    queryFn: socialApi.getMyFriends,
    staleTime: 30_000,
  })

  const filtered = friends.filter((f) => {
    const q = search.toLowerCase()
    return (
      f.friend.username.toLowerCase().includes(q) ||
      (f.friend.display_name ?? '').toLowerCase().includes(q)
    )
  })

  const handleSelect = async (friend: Friend['friend']) => {
    if (startingId) return
    setErrorMsg(null)
    setStartingId(friend.user_id)
    try {
      const conv = await chatApi.createDirectConversation(friend.user_id)
      onNavigate(conv.conversation_id)
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: unknown } } })?.response?.data?.message ??
        'No se pudo abrir el chat'
      setErrorMsg(typeof msg === 'string' ? msg : 'Error al abrir el chat')
      setStartingId(null)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm px-0 sm:px-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-sm rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 shrink-0">
          <h2 className="text-base font-bold text-gray-900">Nueva conversación</h2>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100 text-gray-400">
            <X size={18} />
          </button>
        </div>

        {/* Search */}
        <div className="px-5 pb-3 shrink-0">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              autoFocus
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar amigo..."
              className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:border-transparent"
              style={{ '--tw-ring-color': BRAND } as React.CSSProperties}
            />
          </div>
          {errorMsg && (
            <p className="text-xs text-red-500 mt-2 px-1">{errorMsg}</p>
          )}
        </div>

        {/* List */}
        <div className="overflow-y-auto flex-1 pb-4">
          {isLoading && (
            <div className="flex justify-center py-8">
              <Loader2 size={20} className="animate-spin text-gray-300" />
            </div>
          )}

          {!isLoading && filtered.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-8">
              {friends.length === 0
                ? 'No tenés conexiones todavía'
                : 'Ningún amigo coincide con la búsqueda'}
            </p>
          )}

          {filtered.map((f) => {
            const name = f.friend.display_name || f.friend.username
            const isLoading = startingId === f.friend.user_id

            return (
              <button
                key={f.friendship_id}
                onClick={() => handleSelect(f.friend)}
                disabled={!!startingId}
                className="w-full flex items-center gap-3 px-5 py-3 hover:bg-gray-50 transition-colors text-left disabled:opacity-60"
              >
                {isLoading ? (
                  <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-white" style={{ backgroundColor: BRAND }}>
                    <Loader2 size={14} className="animate-spin" />
                  </div>
                ) : (
                  <UserAvatar userId={f.friend.user_id} name={name} size={40} />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{name}</p>
                  <p className="text-xs text-gray-400 truncate">@{f.friend.username}</p>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ── ChatSidebar ───────────────────────────────────────────────────────────────

/** Lista de conversaciones (columna izquierda de /chat). */
export function ChatSidebar({ activeId, currentUserId }: { activeId?: string; currentUserId: string }) {
  const router = useRouter()
  const [showNew, setShowNew] = useState(false)
  const [search, setSearch] = useState('')

  const { data: conversations, isLoading, isError, refetch } = useQuery({
    queryKey: ['chat', 'conversations'],
    queryFn: chatApi.getConversations,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  })

  const totalUnread = conversations?.reduce((acc, c) => acc + (c.conversation_id === activeId ? 0 : c.unread_count), 0) ?? 0

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!conversations) return []
    if (!q) return conversations
    return conversations.filter((c) => {
      const name = getConversationName(c, currentUserId).toLowerCase()
      return name.includes(q) || c.members.some((m) => m.username.toLowerCase().includes(q))
    })
  }, [conversations, search, currentUserId])

  return (
    <aside className="flex flex-col h-full min-h-0 bg-white">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-3 shrink-0">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Mensajes</h1>
          <p className="text-xs text-gray-400">{totalUnread > 0 ? `${totalUnread} sin leer` : 'Estás al día'}</p>
        </div>
        <button
          onClick={() => setShowNew(true)}
          title="Nueva conversación"
          className="w-9 h-9 rounded-full flex items-center justify-center transition-opacity hover:opacity-80"
          style={{ backgroundColor: BRAND }}
        >
          <PenSquare size={16} className="text-white" />
        </button>
      </div>

      {/* Buscador */}
      <div className="px-4 pb-3 shrink-0">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar chat…"
            className="w-full pl-8 pr-3 py-2 text-sm bg-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#65558F] focus:bg-white"
          />
        </div>
      </div>

      {/* Lista */}
      <div className="flex-1 min-h-0 overflow-y-auto px-2 pb-2">
        {isLoading && (
          <div className="flex justify-center py-12">
            <Loader2 size={18} className="animate-spin text-gray-300" />
          </div>
        )}

        {isError && (
          <div className="py-12 text-center">
            <p className="text-sm text-gray-500 mb-2">No se pudieron cargar los chats</p>
            <button onClick={() => refetch()} className="text-sm font-medium" style={{ color: BRAND }}>Reintentar</button>
          </div>
        )}

        {!isLoading && !isError && conversations?.length === 0 && (
          <div className="py-12 text-center px-4">
            <MessageSquare size={32} className="mx-auto mb-3 text-gray-300" />
            <p className="text-sm font-medium text-gray-500">No tenés conversaciones</p>
            <button
              onClick={() => setShowNew(true)}
              className="mt-3 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold text-white"
              style={{ backgroundColor: BRAND }}
            >
              <PenSquare size={12} /> Nueva conversación
            </button>
          </div>
        )}

        {!isLoading && conversations && conversations.length > 0 && filtered.length === 0 && (
          <p className="text-xs text-gray-400 text-center py-8">Ningún chat coincide con “{search}”.</p>
        )}

        {filtered.map((conv) => (
          <ConversationItem
            key={conv.conversation_id}
            conv={conv}
            currentUserId={currentUserId}
            active={conv.conversation_id === activeId}
            onClick={() => router.push(`/chat/${conv.conversation_id}`)}
          />
        ))}
      </div>

      {showNew && (
        <NewConversationModal
          onClose={() => setShowNew(false)}
          onNavigate={(convId) => {
            setShowNew(false)
            router.push(`/chat/${convId}`)
          }}
        />
      )}
    </aside>
  )
}
