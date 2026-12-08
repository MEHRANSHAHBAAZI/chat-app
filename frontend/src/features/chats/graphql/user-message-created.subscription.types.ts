import type { ChatMessage } from './chat-messages.types'

export interface UserMessageCreatedSubscriptionData {
  userMessageCreated: ChatMessage
}
