import { Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { MessageCreatedEvent } from './chat-event.types';

@Injectable()
export class ChatEventPublisher {
  constructor(private readonly redisService: RedisService) {}

  async publishMessageCreated(
    event: MessageCreatedEvent,
  ): Promise<void> {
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
