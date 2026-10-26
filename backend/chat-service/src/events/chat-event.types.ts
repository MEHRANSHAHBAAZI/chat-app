export interface MessageCreatedEvent {
  eventId: string;
  eventType: 'message.created';
  chatId: number;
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