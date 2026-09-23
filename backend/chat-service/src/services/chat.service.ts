import { Injectable } from '@nestjs/common';

import { PrismaService } from './prisma.service';
import { CreateChatInput } from '../models/graphql-model/chat-graphql-model';

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  health() {
    return { status: 200 };
  }

  async createChat(userId: number, input: CreateChatInput) {
    const chat = await this.prisma.chat.create({
      data: {
        name: input.name,
        type: input.type,
        creatorId: userId,
        members: {
          create: [
            {
              userId,
            },
            ...input.userIds
              .filter((id) => id !== userId)
              .map((id) => ({
                userId: id,
              })),
          ],
        },
      },
    });

    return chat;
  }
}
