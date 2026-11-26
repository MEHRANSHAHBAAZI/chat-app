export interface ChatMessage {
  id: string
  chatId: number
  senderId: number
  content: string
  sequenceNumber: number
  createdAt: string
}

export interface ChatMessagesQueryData {
  chatMessages: ChatMessage[]
}

export interface ChatMessagesQueryVariables {
  chatId: number
}