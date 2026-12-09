import { gql, type TypedDocumentNode } from '@apollo/client'

import type {
  LoginMutationData,
  LoginMutationVariables,
} from './login.types'

export const LOGIN_MUTATION: TypedDocumentNode<
  LoginMutationData,
  LoginMutationVariables
> = gql`
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      accessToken
      user {
        id
        username
        displayName
        email
        createdAt
        updatedAt
      }
    }
  }
`
