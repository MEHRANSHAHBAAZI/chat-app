export type ChatType = 'DIRECT' | 'GROUP'

export interface Chat {
  id: string
  name: string
  type: ChatType
  creatorId: number
  createdAt: string
  updatedAt: string
}

export interface MyChatsQueryData {
  myChats: Chat[]
}
