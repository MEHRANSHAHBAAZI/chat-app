import { gql, type TypedDocumentNode } from '@apollo/client'

import type {
  ChatMessagesQueryData,
  ChatMessagesQueryVariables,
} from './chat-messages.types'

export const CHAT_MESSAGES_QUERY: TypedDocumentNode<
  ChatMessagesQueryData,
  ChatMessagesQueryVariables
> = gql`
  query ChatMessages($chatId: Float!) {
    chatMessages(chatId: $chatId) {
      id
      chatId
      senderId
      content
      sequenceNumber
      createdAt
    }
  }
`
