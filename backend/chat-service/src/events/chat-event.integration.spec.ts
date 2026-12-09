import { Test, TestingModule } from '@nestjs/testing';
import { PubSub } from 'graphql-subscriptions';
import { RedisService } from '../redis/redis.service';
import { ChatEventPublisher } from './chat-event.publisher';
import { ChatEventSubscriber } from './chat-event.subscriber';
import { CHAT_PUB_SUB } from './chat-pubsub.provider';
import { MessageCreatedEvent } from './chat-event.types';

describe('ChatEvent Redis integration', () => {
  let redisModule: TestingModule;
  let publisher: ChatEventPublisher;
  let subscriberA: ChatEventSubscriber;
  let subscriberB: ChatEventSubscriber;
  let pubSubA: PubSub;
  let pubSubB: PubSub;

  beforeAll(async () => {
    redisModule = await Test.createTestingModule({
      providers: [RedisService],
    }).compile();

    const redisService = redisModule.get(RedisService);
    await redisService.onModuleInit();

    const client = redisService.getClient();

    if (client.status !== 'ready') {
      await new Promise<void>((resolve, reject) => {
        client.once('ready', resolve);
        client.once('error', reject);
      });
    }

    publisher = new ChatEventPublisher(redisService);

    pubSubA = new PubSub();
    pubSubB = new PubSub();

    const moduleA = await Test.createTestingModule({
      providers: [
        ChatEventSubscriber,
        { provide: RedisService, useValue: redisService },
        { provide: CHAT_PUB_SUB, useValue: pubSubA },
      ],
    }).compile();

    const moduleB = await Test.createTestingModule({
      providers: [
        ChatEventSubscriber,
        { provide: RedisService, useValue: redisService },
        { provide: CHAT_PUB_SUB, useValue: pubSubB },
      ],
    }).compile();

    subscriberA = moduleA.get(ChatEventSubscriber);
    subscriberB = moduleB.get(ChatEventSubscriber);

    await subscriberA.onModuleInit();
    await subscriberB.onModuleInit();
  });

  afterAll(async () => {
    if (subscriberA) await subscriberA.onModuleDestroy();
    if (subscriberB) await subscriberB.onModuleDestroy();
    if (redisModule) await redisModule.close();
  });

  it('forwards a Redis event to both independent local GraphQL PubSub instances', async () => {
    const iteratorA = await pubSubA.asyncIterableIterator(
      'chat.456.messageCreated',
    );
    const iteratorB = await pubSubB.asyncIterableIterator(
      'chat.456.messageCreated',
    );
    const userIteratorA = await pubSubA.asyncIterableIterator(
      'user.456.messageCreated',
    );
    const userIteratorB = await pubSubB.asyncIterableIterator(
      'user.456.messageCreated',
    );

    const event: MessageCreatedEvent = {
      eventId: `integration-${Date.now()}`,
      eventType: 'message.created',
      chatId: 456,
      recipientUserIds: [123, 456],
      occurredAt: new Date().toISOString(),
      message: {
        id: 789,
        chatId: 456,
        senderId: 123,
        content: 'Redis integration test',
        sequenceNumber: 1,
        createdAt: new Date().toISOString(),
      },
    };

    try {
      const resultPromise = Promise.all([
        iteratorA.next(),
        iteratorB.next(),
        userIteratorA.next(),
        userIteratorB.next(),
      ]);

      await publisher.publishMessageCreated(event);

      const [resultA, resultB, userResultA, userResultB] =
        await resultPromise;

      const expectedPayload = {
        messageCreated: {
          ...event.message,
          createdAt: new Date(event.message.createdAt),
        },
      };

      expect(resultA.value).toEqual(expectedPayload);
      expect(resultB.value).toEqual(expectedPayload);
      expect(userResultA.value).toEqual({
        userMessageCreated: expectedPayload.messageCreated,
      });
      expect(userResultB.value).toEqual({
        userMessageCreated: expectedPayload.messageCreated,
      });
    } finally {
      await iteratorA.return?.();
      await iteratorB.return?.();
      await userIteratorA.return?.();
      await userIteratorB.return?.();
    }
  });
});