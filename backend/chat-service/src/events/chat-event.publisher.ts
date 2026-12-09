import { Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import {
  ChatCreatedEvent,
  ChatEvent,
  MessageCreatedEvent,
} from './chat-event.types';

@Injectable()
export class ChatEventPublisher {
  constructor(private readonly redisService: RedisService) {}

  async publishMessageCreated(
    event: MessageCreatedEvent,
  ): Promise<void> {
    await this.publish(event);
  }

  async publishChatCreated(event: ChatCreatedEvent): Promise<void> {
    await this.publish(event);
  }

  private async publish(event: ChatEvent): Promise<void> {
    let payload: string;

    try {
      payload = JSON.stringify(event);
    } catch (error) {
      throw new Error(`Failed to serialize event: ${
        error instanceof Error ? error.message : String(error)
      }`);
    }

    await this.redisService
      .getClient()
      .publish('chat:events', payload);
  }
}
