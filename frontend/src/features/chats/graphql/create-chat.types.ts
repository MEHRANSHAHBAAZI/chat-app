import type { Chat } from './my-chats.types'

export interface CreateChatInput {
  name: string
  type: 'DIRECT' | 'GROUP'
  userIds: number[]
}

export interface CreateChatMutationVariables {
  input: CreateChatInput
}

export interface CreateChatMutationData {
  createChat: Chat
}
