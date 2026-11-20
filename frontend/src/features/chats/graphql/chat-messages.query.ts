import { gql, type TypedDocumentNode } from '@apollo/client'

import type {
  ChatMessagesQueryData,
} from './chat-messages.types'

export interface ChatMessagesQueryVariables {
  chatId: number
}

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
