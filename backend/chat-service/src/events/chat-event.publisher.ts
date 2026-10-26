
import { Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { MessageCreatedEvent } from './chat-event.types';

@Injectable()
export class ChatEventPublisher {
  constructor(private readonly redisService: RedisService) {}

  async publishMessageCreated(
    event: MessageCreatedEvent,
  ): Promise<void> {
    const payload = JSON.stringify(event);

    await this.redisService
      .getClient()
      .publish('chat:events', payload);
  }
}
