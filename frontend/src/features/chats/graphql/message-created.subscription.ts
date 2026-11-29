import { gql, type TypedDocumentNode } from '@apollo/client'

import type { ChatMessage } from './chat-messages.types'

export interface MessageCreatedSubscriptionData {
  messageCreated: ChatMessage
}

export interface MessageCreatedSubscriptionVariables {
  chatId: number
}

export const MESSAGE_CREATED_SUBSCRIPTION: TypedDocumentNode<
  MessageCreatedSubscriptionData,
  MessageCreatedSubscriptionVariables
> = gql`
  subscription MessageCreated($chatId: Int!) {
    messageCreated(chatId: $chatId) {
      id
      chatId
      senderId
      content
      sequenceNumber
      createdAt
    }
  }
`
