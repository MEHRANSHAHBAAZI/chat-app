export enum ChatType {
  DIRECT = 'DIRECT',
  GROUP = 'GROUP',
}

export interface Chat {
  id: number;
  type: ChatType;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatMember {
  id: number;
  chatId: number;
  userId: number;
  joinedAt: Date;
}

export interface Message {
  id: number;
  chatId: number;
  senderId: number;
  content: string;
  sequenceNumber: number;
  createdAt: Date;
}