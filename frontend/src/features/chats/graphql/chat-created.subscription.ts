import { gql, type TypedDocumentNode } from '@apollo/client'

import type { ChatCreatedSubscriptionData } from './chat-created.subscription.types'

export const CHAT_CREATED_SUBSCRIPTION: TypedDocumentNode<
  ChatCreatedSubscriptionData
> = gql`
  subscription ChatCreated {
    chatCreated
  }
`
