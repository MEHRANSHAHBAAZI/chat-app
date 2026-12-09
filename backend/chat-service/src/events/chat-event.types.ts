export interface MessageCreatedEvent {
  eventId: string;
  eventType: 'message.created';
  chatId: number;
  recipientUserIds: number[];
  occurredAt: string;
  message: {
    id: number;
    chatId: number;
    senderId: number;
    content: string;
    sequenceNumber: number;
    createdAt: string;
  };
}

export interface ChatCreatedEvent {
  eventId: string;
  eventType: 'chat.created';
  chatId: number;
  recipientUserIds: number[];
  occurredAt: string;
}

export type ChatEvent = MessageCreatedEvent | ChatCreatedEvent;