import { gql, type TypedDocumentNode } from '@apollo/client'

import type {
  SendMessageMutationData,
  SendMessageMutationVariables,
} from './send-message.types'

export const SEND_MESSAGE_MUTATION: TypedDocumentNode<
  SendMessageMutationData,
  SendMessageMutationVariables
> = gql`
  mutation SendMessage($input: SendMessageInput!) {
    sendMessage(input: $input) {
      id
      chatId
      senderId
      content
      sequenceNumber
      createdAt
    }
  }
`
