import { gql, type TypedDocumentNode } from '@apollo/client'

import type { UserMessageCreatedSubscriptionData } from './user-message-created.subscription.types'

export const USER_MESSAGE_CREATED_SUBSCRIPTION: TypedDocumentNode<
  UserMessageCreatedSubscriptionData
> = gql`
  subscription UserMessageCreated {
    userMessageCreated {
      id
      chatId
      senderId
      content
      sequenceNumber
      createdAt
    }
  }
`
