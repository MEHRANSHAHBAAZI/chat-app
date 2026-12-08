import { gql, type TypedDocumentNode } from '@apollo/client'

import type {
  MarkChatReadMutationData,
  MarkChatReadMutationVariables,
} from './mark-chat-read.types'

export const MARK_CHAT_READ_MUTATION: TypedDocumentNode<
  MarkChatReadMutationData,
  MarkChatReadMutationVariables
> = gql`
  mutation MarkChatRead($chatId: Int!, $throughSequenceNumber: Int!) {
    markChatRead(
      chatId: $chatId
      throughSequenceNumber: $throughSequenceNumber
    )
  }
`
