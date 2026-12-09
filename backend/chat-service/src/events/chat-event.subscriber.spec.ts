import { Test, TestingModule } from '@nestjs/testing';
import { RedisService } from '../redis/redis.service';
import { ChatEventSubscriber } from './chat-event.subscriber';
import { CHAT_PUB_SUB } from './chat-pubsub.provider';

describe('ChatEventSubscriber', () => {
    let moduleRef: TestingModule;
    let subscriberService: ChatEventSubscriber;

    const redisSubscriber = {
        on: jest.fn(),
        subscribe: jest.fn().mockResolvedValue(1),
        quit: jest.fn().mockResolvedValue('OK'),
    };

    const redisClient = {
        duplicate: jest.fn().mockReturnValue(redisSubscriber),
    };

    const redisService = {
        getClient: jest.fn().mockReturnValue(redisClient),
    };

    const pubSub = {
        publish: jest.fn().mockResolvedValue(undefined),
    };

    beforeEach(async () => {
        jest.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ChatEventSubscriber,
                { provide: RedisService, useValue: redisService },
                { provide: CHAT_PUB_SUB, useValue: pubSub },
            ],
        }).compile();

        moduleRef = module;
        subscriberService = module.get(ChatEventSubscriber);
    });

    afterEach(async () => {
        await moduleRef.close();
    });

    it('subscribes to chat:events', async () => {
        await subscriberService.onModuleInit();

        expect(redisClient.duplicate).toHaveBeenCalled();
        expect(redisSubscriber.subscribe).toHaveBeenCalledWith('chat:events');
    });

    it('forwards a valid message.created event to local GraphQL PubSub', async () => {
        await subscriberService.onModuleInit();

        const onCall = redisSubscriber.on.mock.calls.find(
            (call: unknown[]) => call[0] === 'message',
        );
        expect(onCall).toBeDefined();

        const handler = onCall![1] as (
            channel: string,
            message: string,
        ) => void;

        const event = {
            eventId: 'event-1',
            eventType: 'message.created',
            chatId: 456,
            recipientUserIds: [123, 456],
            occurredAt: '2026-10-22T07:00:00.000Z',
            message: {
                id: 789,
                chatId: 456,
                senderId: 123,
                content: 'Hello!',
                sequenceNumber: 1,
                createdAt: '2026-10-22T07:00:00.000Z',
            },
        };

        handler('chat:events', JSON.stringify(event));

        await new Promise((resolve) => setImmediate(resolve));

        expect(pubSub.publish).toHaveBeenCalledWith(
            'chat.456.messageCreated',
            {
                messageCreated: {
                    ...event.message,
                    createdAt: new Date(event.message.createdAt),
                }
            }
        );
        expect(pubSub.publish).toHaveBeenCalledWith(
            'user.123.messageCreated',
            {
                userMessageCreated: {
                    ...event.message,
                    createdAt: new Date(event.message.createdAt),
                },
            },
        );
        expect(pubSub.publish).toHaveBeenCalledWith(
            'user.456.messageCreated',
            {
                userMessageCreated: {
                    ...event.message,
                    createdAt: new Date(event.message.createdAt),
                },
            },
        );
    });

    it('forwards chat.created events to their recipients', async () => {
        await subscriberService.onModuleInit();

        const onCall = redisSubscriber.on.mock.calls.find(
            (call: unknown[]) => call[0] === 'message',
        );
        const handler = onCall![1] as (
            channel: string,
            message: string,
        ) => void;

        handler(
            'chat:events',
            JSON.stringify({
                eventId: 'chat-event-1',
                eventType: 'chat.created',
                chatId: 456,
                recipientUserIds: [123, 456],
                occurredAt: '2026-10-22T07:00:00.000Z',
            }),
        );

        await new Promise((resolve) => setImmediate(resolve));

        expect(pubSub.publish).toHaveBeenCalledWith(
            'user.123.chatCreated',
            { chatCreated: 456 },
        );
        expect(pubSub.publish).toHaveBeenCalledWith(
            'user.456.chatCreated',
            { chatCreated: 456 },
        );
    });

    it('ignores malformed JSON without publishing', async () => {
        await subscriberService.onModuleInit();

        const onCall = redisSubscriber.on.mock.calls.find(
            (call: unknown[]) => call[0] === 'message',
        );
        const handler = onCall![1] as (
            channel: string,
            message: string,
        ) => void;

        handler('chat:events', '{invalid-json');

        await new Promise((resolve) => setImmediate(resolve));

        expect(pubSub.publish).not.toHaveBeenCalled();
    });

    it('ignores unsupported events without publishing', async () => {
        await subscriberService.onModuleInit();

        const onCall = redisSubscriber.on.mock.calls.find(
            (call: unknown[]) => call[0] === 'message',
        );
        const handler = onCall![1] as (
            channel: string,
            message: string,
        ) => void;
        const unsupportedEvent = {
            eventId: 'event-2',
            eventType: 'message.deleted',
            chatId: 456,
            recipientUserIds: [123, 456],
            occurredAt: '2026-10-22T07:00:00.000Z',
            message: {
                id: 789,
                chatId: 456,
                senderId: 123,
                content: 'Hello!',
                sequenceNumber: 1,
                createdAt: '2026-10-22T07:00:00.000Z',
            },
        };

        handler('chat:events', JSON.stringify(unsupportedEvent));

        await new Promise((resolve) => setImmediate(resolve));

        expect(pubSub.publish).not.toHaveBeenCalled();
    });

    it('logs processing errors without crashing when GraphQL PubSub fails', async () => {
        const loggerErrorSpy = jest
            .spyOn(
                (subscriberService as any).logger,
                'error',
            )
            .mockImplementation(() => undefined);

        await subscriberService.onModuleInit();

        const onCall = redisSubscriber.on.mock.calls.find(
            (call: unknown[]) => call[0] === 'message',
        );

        const handler = onCall![1] as (
            channel: string,
            message: string,
        ) => void;

        pubSub.publish.mockRejectedValueOnce(
            new Error('GraphQL PubSub failed'),
        );

        const event = {
            eventId: 'event-error-1',
            eventType: 'message.created',
            chatId: 456,
            recipientUserIds: [123, 456],
            occurredAt: '2026-10-22T07:00:00.000Z',
            message: {
                id: 789,
                chatId: 456,
                senderId: 123,
                content: 'Hello!',
                sequenceNumber: 1,
                createdAt: '2026-10-22T07:00:00.000Z',
            },
        };

        expect(() => {
            handler('chat:events', JSON.stringify(event));
        }).not.toThrow();

        await new Promise((resolve) => setImmediate(resolve));

        expect(pubSub.publish).toHaveBeenCalledWith(
            'chat.456.messageCreated',
            {
                messageCreated: {
                    ...event.message,
                    createdAt: new Date(event.message.createdAt),
                }
            }
        );

        expect(loggerErrorSpy).toHaveBeenCalledWith(
            'Failed to process Redis event: GraphQL PubSub failed',
        );

        loggerErrorSpy.mockRestore();
    });

    it('closes the subscriber connection on shutdown', async () => {
        await subscriberService.onModuleInit();
        await subscriberService.onModuleDestroy();

        expect(redisSubscriber.quit).toHaveBeenCalled();
    });
});
