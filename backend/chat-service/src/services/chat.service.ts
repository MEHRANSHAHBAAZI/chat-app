import { Injectable } from '@nestjs/common';

import { PrismaService } from './prisma.service';
import { ChatMembershipService } from './chat-membership.service';
import { CreateChatInput } from '../models/graphql-model/chat-graphql-model';

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly chatMembershipService: ChatMembershipService,
  ) {}

  health() {
    return { status: 200 };
  }

  async createChat(userId: number, input: CreateChatInput) {
    const chat = await this.prisma.chat.create({
      data: {
        name: input.name,
        type: input.type,
        creatorId: userId,
      },
    });

    const memberIds = [
      userId,
      ...input.userIds.filter((id) => id !== userId),
    ];

    for (const memberId of memberIds) {
      await this.chatMembershipService.addMember(chat.id, memberId);
    }

    return chat;
  }

  async getMyChats(userId: number) {
    return this.prisma.chat.findMany({
      where: {
        members: {
          some: {
            userId,
          },
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });
  }

  async getChatMessages(chatId: number, userId: number) {
    await this.chatMembershipService.requireMembership(chatId, userId);

    return this.prisma.message.findMany({
      where: {
        chatId,
      },
      orderBy: {
        sequenceNumber: 'asc',
      },
    });
  }
}
