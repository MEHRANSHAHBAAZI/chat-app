import { gql, type TypedDocumentNode } from '@apollo/client'

import type {
  CreateChatMutationData,
  CreateChatMutationVariables,
} from './create-chat.types'

export const CREATE_CHAT_MUTATION: TypedDocumentNode<
  CreateChatMutationData,
  CreateChatMutationVariables
> = gql`
  mutation CreateChat($input: CreateChatInput!) {
    createChat(input: $input) {
      id
      name
      type
      creatorId
      createdAt
      updatedAt
    }
  }
`
