
import { Test, TestingModule } from '@nestjs/testing';
import { RedisService } from '../redis/redis.service';
import { ChatEventPublisher } from './chat-event.publisher';
import { MessageCreatedEvent } from './chat-event.types';

describe('ChatEventPublisher', () => {
  let publisher: ChatEventPublisher;

  const redisClient = {
    publish: jest.fn().mockResolvedValue(1),
  };

  const redisService = {
    getClient: jest.fn().mockReturnValue(redisClient),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatEventPublisher,
        { provide: RedisService, useValue: redisService },
      ],
    }).compile();

    publisher = module.get(ChatEventPublisher);
  });

  it('publishes the serialized event to chat:events', async () => {
    const event: MessageCreatedEvent = {
      eventId: 'event-123',
      eventType: 'message.created',
      chatId: 456,
      recipientUserIds: [123, 456],
      occurredAt: '2026-10-21T08:00:00.000Z',
      message: {
        id: 789,
        chatId: 456,
        senderId: 123,
        content: 'Hello Bob!',
        sequenceNumber: 1,
        createdAt: '2026-10-21T08:00:00.000Z',
      },
    };

    await publisher.publishMessageCreated(event);

    expect(redisClient.publish).toHaveBeenCalledWith(
      'chat:events',
      JSON.stringify(event),
    );
  });

  it('publishes chat-created events to chat:events', async () => {
    const event = {
      eventId: 'chat-event-123',
      eventType: 'chat.created' as const,
      chatId: 456,
      recipientUserIds: [123, 456],
      occurredAt: '2026-10-21T08:00:00.000Z',
    };

    await publisher.publishChatCreated(event);

    expect(redisClient.publish).toHaveBeenCalledWith(
      'chat:events',
      JSON.stringify(event),
    );
  });

  it('propagates Redis publishing errors', async () => {
    redisClient.publish.mockRejectedValueOnce(
      new Error('Redis unavailable'),
    );

    await expect(
      publisher.publishMessageCreated({
        eventId: 'event-124',
        eventType: 'message.created',
        chatId: 456,
        recipientUserIds: [123, 456],
        occurredAt: '2026-10-21T08:00:00.000Z',
        message: {
          id: 790,
          chatId: 456,
          senderId: 123,
          content: 'Another message',
          sequenceNumber: 2,
          createdAt: '2026-10-21T08:00:00.000Z',
        },
      }),
    ).rejects.toThrow('Redis unavailable');
  });
});
