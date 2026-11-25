import type { CreateChatInput } from '../graphql/create-chat.types'
import type { ChatMessage } from '../graphql/chat-messages.types'

export type { ChatType } from '../constants/chat.constants'

export type ChatUserId = string

export interface NewChatModalProps {
  onClose: () => void
}

export type NewChatName = CreateChatInput['name']

export interface MessageInputProps {
  chatId: number
}

export interface ConversationViewProps {
  messages: ChatMessage[]
  loading: boolean
  error?: { message: string }
  currentUserId: string | null
}
