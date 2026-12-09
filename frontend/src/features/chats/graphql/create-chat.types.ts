import type { Chat } from './my-chats.types'
import type { ChatType } from '../constants/chat.constants'

export interface CreateChatInput {
  name: string
  type: ChatType
  userIds: number[]
}

export interface CreateChatMutationVariables {
  input: CreateChatInput
}

export interface CreateChatMutationData {
  createChat: Chat
}
