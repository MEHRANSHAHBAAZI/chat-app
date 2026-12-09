import { gql, type TypedDocumentNode } from '@apollo/client'

import type { ChatHealthQueryData } from './health.types'

export const CHAT_HEALTH_QUERY: TypedDocumentNode<ChatHealthQueryData> = gql`
  query ChatHealth {
    health
  }
`
