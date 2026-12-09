import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { CHAT_PUB_SUB } from './chat-pubsub.provider';
import { Inject } from '@nestjs/common';
import Redis from 'ioredis';
import { PubSub } from 'graphql-subscriptions';
import { RedisService } from '../redis/redis.service';
import {
  ChatCreatedEvent,
  MessageCreatedEvent,
} from './chat-event.types';

export const CHAT_EVENTS_CHANNEL = 'chat:events';

@Injectable()
export class ChatEventSubscriber
  implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ChatEventSubscriber.name);
  private subscriber!: Redis;

  constructor(
    private readonly redisService: RedisService,
    @Inject(CHAT_PUB_SUB)
    private readonly pubSub: PubSub,
  ) { }

  async onModuleInit(): Promise<void> {
    this.subscriber = this.redisService.getClient().duplicate();

    this.subscriber.on('error', (error) => {
      this.logger.error(`Redis subscriber error: ${error.message}`);
    });

    this.subscriber.on('message', (_channel, rawMessage) => {
      void this.handleMessage(rawMessage).catch((error: unknown) => {
        this.logger.error(
          `Failed to process Redis event: ${error instanceof Error ? error.message : String(error)
          }`,
        );
      });
    });

    await this.subscriber.subscribe(CHAT_EVENTS_CHANNEL);
    this.logger.log(`Subscribed to ${CHAT_EVENTS_CHANNEL}`);
  }

  private async handleMessage(rawMessage: string): Promise<void> {
    let event: unknown;

    try {
      event = JSON.parse(rawMessage);
    } catch {
      this.logger.warn('Ignoring malformed Redis event');
      return;
    }

    if (this.isChatCreatedEvent(event)) {
      await Promise.all(
        event.recipientUserIds.map((userId) =>
          this.pubSub.publish(`user.${userId}.chatCreated`, {
            chatCreated: event.chatId,
          }),
        ),
      );
      return;
    }

    if (!this.isMessageCreatedEvent(event)) {
      this.logger.warn('Ignoring invalid or unsupported Redis event');
      return;
    }

    await Promise.all([
      this.pubSub.publish(`chat.${event.chatId}.messageCreated`, {
        messageCreated: {
          ...event.message,
          createdAt: new Date(event.message.createdAt),
        },
      }),
      ...event.recipientUserIds.map((userId) =>
        this.pubSub.publish(`user.${userId}.messageCreated`, {
          userMessageCreated: {
            ...event.message,
            createdAt: new Date(event.message.createdAt),
          },
        }),
      ),
    ]);
  }

  private isChatCreatedEvent(value: unknown): value is ChatCreatedEvent {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const event = value as Record<string, unknown>;

    return (
      event.eventType === 'chat.created' &&
      typeof event.eventId === 'string' &&
      typeof event.chatId === 'number' &&
      Number.isInteger(event.chatId) &&
      Array.isArray(event.recipientUserIds) &&
      event.recipientUserIds.every(
        (userId) => typeof userId === 'number' && Number.isInteger(userId),
      ) &&
      typeof event.occurredAt === 'string'
    );
  }

  private isMessageCreatedEvent(
    value: unknown,
  ): value is MessageCreatedEvent {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const event = value as Record<string, unknown>;
    const {
      eventType,
      eventId,
      chatId,
      recipientUserIds,
      occurredAt,
      message,
    } = event;

    if (
      eventType !== 'message.created' ||
      typeof eventId !== 'string' ||
      typeof chatId !== 'number' ||
      !Number.isInteger(chatId) ||
      !Array.isArray(recipientUserIds) ||
      !recipientUserIds.every(
        (userId) => typeof userId === 'number' && Number.isInteger(userId),
      ) ||
      typeof occurredAt !== 'string'
    ) {
      return false;
    }

    if (typeof message !== 'object' || message === null) {
      return false;
    }

    const {
      id,
      chatId: messageChatId,
      senderId,
      content,
      sequenceNumber,
      createdAt,
    } = message as Record<string, unknown>;

    return (
      typeof id === 'number' &&
      Number.isInteger(id) &&
      messageChatId === chatId &&
      typeof senderId === 'number' &&
      typeof content === 'string' &&
      typeof sequenceNumber === 'number' &&
      typeof createdAt === 'string'
    );
  }

  async onModuleDestroy(): Promise<void> {
    if (this.subscriber) {
      await this.subscriber.quit();
    }
  }
}
