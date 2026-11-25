import type { CHAT_TYPES } from '../constants/chat.constants'
import type { CreateChatInput } from '../graphql/create-chat.types'

export type ChatType =
  (typeof CHAT_TYPES)[keyof typeof CHAT_TYPES]

export type ChatUserId = string

export interface NewChatModalProps {
  onClose: () => void
}

export type NewChatName = CreateChatInput['name']
