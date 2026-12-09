import { gql, type TypedDocumentNode } from '@apollo/client'

import type { MyChatsQueryData } from './my-chats.types'

export const MY_CHATS_QUERY: TypedDocumentNode<MyChatsQueryData> = gql`
  query MyChats {
    myChats {
      id
      name
      type
      creatorId
      createdAt
      updatedAt
      unreadCount
      members {
        id
        chatId
        userId
        joinedAt
      }
    }
  }
`
