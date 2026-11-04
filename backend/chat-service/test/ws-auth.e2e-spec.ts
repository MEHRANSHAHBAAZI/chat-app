import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createClient, Client } from 'graphql-ws';
import WebSocket from 'ws';
import { PubSub } from 'graphql-subscriptions';
import { AppModule } from '../src/app.module';
import { ChatMembershipService } from '../src/services/chat-membership.service';
import { CHAT_PUB_SUB } from '../src/events/chat-pubsub.provider';

describe('WebSocket Authentication (e2e)', () => {
    let app: INestApplication;
    let jwtService: JwtService;
    let pubSub: PubSub;

    let membershipMock: {
        requireMembership: jest.Mock;
    };

    let client: Client | undefined;

    const createWsClient = (token?: string) => {
        const address = app.getHttpServer().address() as {
            port: number;
        };

        let resolveClosed!: (code: number) => void;

        const closed = new Promise<number>((resolve) => {
            resolveClosed = resolve;
        });

        const wsClient = createClient({
            url: `ws://localhost:${address.port}/graphql`,
            webSocketImpl: WebSocket,
            retryAttempts: 0,
            connectionParams: token
                ? { Authorization: `Bearer ${token}` }
                : {},
            on: {
                connected: () => {
                    console.log('WS CONNECTED');
                },
                closed: (event) => {
                    if (
                        typeof event === 'object' &&
                        event !== null &&
                        'code' in event &&
                        typeof event.code === 'number'
                    ) {
                        console.log('WS CLOSED:', event.code);
                        resolveClosed(event.code);
                    } else {
                        resolveClosed(1006);
                    }
                },
                error: (error) => {
                    console.error('WS ERROR:', error);
                },
            },
        });

        client = wsClient;

        return { wsClient, closed };
    };

    const closeClient = async () => {
        if (client) {
            await client.dispose();
            client = undefined;
        }
    };

    beforeAll(async () => {
        membershipMock = {
            requireMembership: jest.fn().mockResolvedValue(undefined),
        };

        const moduleFixture: TestingModule =
            await Test.createTestingModule({
                imports: [AppModule],
            })
                .overrideProvider(ChatMembershipService)
                .useValue(membershipMock)
                .compile();

        app = moduleFixture.createNestApplication();

        await app.init();
        await app.listen(0);

        jwtService = app.get(JwtService);
        pubSub = app.get<PubSub>(CHAT_PUB_SUB);
    });

    afterEach(async () => {
        await closeClient();
        jest.clearAllMocks();
    });

    afterAll(async () => {
        await app.close();
    });

    it(
        'accepts a valid JWT and provides the authenticated user to the subscription resolver',
        async () => {
            const token = jwtService.sign({
                sub: 123,
                username: 'testuser',
                email: 'test@example.com',
            });

            let resolveMembership!: () => void;
            let rejectMembership!: (error: Error) => void;

            const membershipCalled = new Promise<void>((resolve, reject) => {
                resolveMembership = resolve;
                rejectMembership = reject;
            });

            membershipMock.requireMembership.mockImplementationOnce(
                async (chatId: number, userId: number) => {
                    try {
                        expect(chatId).toBe(456);
                        expect(userId).toBe(123);
                        resolveMembership();
                    } catch (error) {
                        rejectMembership(error as Error);
                        throw error;
                    }
                },
            );

            const { wsClient } = createWsClient(token);

            const subscription = wsClient.subscribe(
                {
                    query: `
            subscription {
              messageCreated(chatId: 456) {
                id
                chatId
                senderId
                content
                sequenceNumber
                createdAt
              }
            }
          `,
                },
                {
                    next: () => undefined,
                    error: (error) => {
                        rejectMembership(
                            new Error(
                                `Subscription failed: ${JSON.stringify(error, null, 2)}`,
                            ),
                        );
                    },
                    complete: () => undefined,
                },
            );

            try {
                await membershipCalled;

                expect(
                    membershipMock.requireMembership,
                ).toHaveBeenCalledWith(456, 123);

                await pubSub.publish('chat.456.messageCreated', {
                    id: 789,
                    chatId: 456,
                    senderId: 123,
                    content: 'WebSocket authentication test',
                    sequenceNumber: 1,
                    createdAt: new Date().toISOString(),
                });
            } finally {
                subscription();
            }
        },
        15000,
    );

    it('rejects an invalid JWT', async () => {
        const { wsClient, closed } = createWsClient('invalid-token');

        wsClient.subscribe(
            {
                query: 'subscription { messageCreated(chatId: 456) { id } }',
            },
            {
                next: () => undefined,
                error: () => undefined,
                complete: () => undefined,
            },
        );

        await expect(closed).resolves.toBe(4403);
    });

    it('rejects an expired JWT', async () => {
        const token = jwtService.sign(
            {
                sub: 123,
                username: 'testuser',
                email: 'test@example.com',
            },
            {
                expiresIn: '-1s',
            },
        );

        const { wsClient, closed } = createWsClient(token);

        wsClient.subscribe(
            {
                query: 'subscription { messageCreated(chatId: 456) { id } }',
            },
            {
                next: () => undefined,
                error: () => undefined,
                complete: () => undefined,
            },
        );

        await expect(closed).resolves.toBe(4403);
    });

    it('rejects a connection without a JWT', async () => {
        const { wsClient, closed } = createWsClient();

        wsClient.subscribe(
            {
                query: 'subscription { messageCreated(chatId: 456) { id } }',
            },
            {
                next: () => undefined,
                error: () => undefined,
                complete: () => undefined,
            },
        );

        await expect(closed).resolves.toBe(4403);
    });
});
