import { gql, type TypedDocumentNode } from '@apollo/client'

import type {
  MessageCreatedSubscriptionData,
  MessageCreatedSubscriptionVariables,
} from './message-created.subscription.types'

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
