import { gql, type TypedDocumentNode } from '@apollo/client'

import type {
  RegisterMutationData,
  RegisterMutationVariables,
} from './register.types'

export const REGISTER_MUTATION: TypedDocumentNode<
  RegisterMutationData,
  RegisterMutationVariables
> = gql`
  mutation Register($input: CreateUserInput!) {
    createUser(input: $input) {
      id
      username
      displayName
      email
      createdAt
      updatedAt
    }
  }
`
