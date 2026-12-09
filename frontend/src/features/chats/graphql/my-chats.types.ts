import type { ChatType } from '../constants/chat.constants'

export interface ChatMember {
  id: number
  chatId: number
  userId: number
  joinedAt: string
}

export interface Chat {
  id: string
  name: string
  type: ChatType
  creatorId: number
  createdAt: string
  updatedAt: string
  members: ChatMember[]
}

export interface MyChat extends Chat {
  unreadCount: number
}

export interface MyChatsQueryData {
  myChats: MyChat[]
}
