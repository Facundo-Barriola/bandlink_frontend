export type ConversationMember = {
  user_id: string
  username: string
  display_name: string
}

export type LastMessage = {
  message_id: string
  body: string | null
  sender_user_id: string
  created_at: string
}

export type Conversation = {
  conversation_id: string
  conversation_type: 'direct' | 'band' | 'booking'
  updated_at: string | null
  unread_count: number
  last_message: LastMessage | null
  members: ConversationMember[]
  /** Solo en chats de banda. */
  band: { band_id: string; name: string } | null
  /** Solo en chats de reserva. `can_send` pasa a false cuando la reserva termina o se cancela. */
  booking: {
    booking_id: string
    starts_at: string
    room_name: string
    studio_name: string
    studio_owner_user_id: string
    can_send: boolean
  } | null
}

export type MessageSender = {
  user_id: string
  username: string
  display_name: string
}

export type Message = {
  message_id: string
  sender_user_id: string
  conversation_id: string
  body: string
  created_at: string
  edited_at: string | null
  users: MessageSender
}

export type MessagesResponse = {
  messages: Message[]
  has_more: boolean
  next_cursor: string | null
}
