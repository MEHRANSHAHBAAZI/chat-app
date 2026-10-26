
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
import { MessageCreatedEvent } from './chat-event.types';

export const CHAT_EVENTS_CHANNEL = 'chat:events';

@Injectable()
export class ChatEventSubscriber
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(ChatEventSubscriber.name);
  private subscriber!: Redis;

  constructor(
    private readonly redisService: RedisService,
    @Inject(CHAT_PUB_SUB)
    private readonly pubSub: PubSub,
  ) {}

  async onModuleInit(): Promise<void> {
    this.subscriber = this.redisService.getClient().duplicate();

    this.subscriber.on('error', (error) => {
      this.logger.error(`Redis subscriber error: ${error.message}`);
    });

    this.subscriber.on('message', (_channel, rawMessage) => {
      void this.handleMessage(rawMessage).catch((error: unknown) => {
        this.logger.error(
          `Failed to process Redis event: ${
            error instanceof Error ? error.message : String(error)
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

    if (!this.isMessageCreatedEvent(event)) {
      this.logger.warn('Ignoring invalid or unsupported Redis event');
      return;
    }

    await this.pubSub.publish(
      `chat.${event.chatId}.messageCreated`,
      event.message,
    );
  }

  private isMessageCreatedEvent(
    value: unknown,
  ): value is MessageCreatedEvent {
    if (typeof value !== 'object' || value === null) return false;

    const event = value as Record<string, unknown>;
    if (
      event.eventType !== 'message.created' ||
      typeof event.eventId !== 'string' ||
      typeof event.chatId !== 'number' ||
      !Number.isInteger(event.chatId) ||
      typeof event.occurredAt !== 'string'
    ) {
      return false;
    }

    if (typeof event.message !== 'object' || event.message === null) {
      return false;
    }

    const message = event.message as Record<string, unknown>;

    return (
      typeof message.id === 'number' &&
      Number.isInteger(message.id) &&
      message.chatId === event.chatId &&
      typeof message.senderId === 'number' &&
      typeof message.content === 'string' &&
      typeof message.sequenceNumber === 'number' &&
      typeof message.createdAt === 'string'
    );
  }

  async onModuleDestroy(): Promise<void> {
    if (this.subscriber) {
      await this.subscriber.quit();
    }
  }
}
