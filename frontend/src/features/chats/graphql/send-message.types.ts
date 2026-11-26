import type { ChatMessage } from './chat-messages.types'

export interface SendMessageInput {
  chatId: number
  content: string
  clientMessageId: string
}

export interface SendMessageMutationVariables {
  input: SendMessageInput
}

export interface SendMessageMutationData {
  sendMessage: ChatMessage
}
