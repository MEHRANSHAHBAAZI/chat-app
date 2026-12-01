import type { ChatMessage } from './chat-messages.types'

export interface MessageCreatedSubscriptionData {
  messageCreated: ChatMessage
}

export interface MessageCreatedSubscriptionVariables {
  chatId: number
}
