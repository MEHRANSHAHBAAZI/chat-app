import { gql, type TypedDocumentNode } from '@apollo/client'

import type { GetUsersQueryData } from './get-users.types'

export const GET_USERS_QUERY: TypedDocumentNode<GetUsersQueryData> = gql`
  query GetUsers {
    getUsers {
      id
      username
      displayName
      email
      createdAt
      updatedAt
    }
  }
`
