import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from './prisma.service';

@Injectable()
export class ChatMembershipService {
  constructor(private readonly prisma: PrismaService) {}

  async addMember(chatId: number, userId: number) {
    const chat = await this.prisma.chat.findUnique({
      where: { id: chatId },
    });

    if (!chat) {
      throw new NotFoundException('Chat not found.');
    }

    const existingMember = await this.prisma.chatMember.findUnique({
      where: {
        chatId_userId: {
          chatId,
          userId,
        },
      },
    });

    if (existingMember) {
      throw new ConflictException(
        'User is already a member of this chat.',
      );
    }

    return this.prisma.chatMember.create({
      data: {
        chatId,
        userId,
      },
    });
  }

  async removeMember(chatId: number, userId: number) {
    const member = await this.prisma.chatMember.findUnique({
      where: {
        chatId_userId: {
          chatId,
          userId,
        },
      },
    });

    if (!member) {
      throw new NotFoundException(
        'User is not a member of this chat.',
      );
    }

    return this.prisma.chatMember.delete({
      where: {
        chatId_userId: {
          chatId,
          userId,
        },
      },
    });
  }

  async isMember(chatId: number, userId: number): Promise<boolean> {
    const member = await this.prisma.chatMember.findUnique({
      where: {
        chatId_userId: {
          chatId,
          userId,
        },
      },
    });

    return !!member;
  }

  async getMembers(chatId: number) {
    const chat = await this.prisma.chat.findUnique({
      where: { id: chatId },
    });

    if (!chat) {
      throw new NotFoundException('Chat not found.');
    }

    return this.prisma.chatMember.findMany({
      where: { chatId },
      orderBy: { joinedAt: 'asc' },
    });
  }

  async requireMembership(
    chatId: number,
    userId: number,
  ): Promise<void> {
    const member = await this.isMember(chatId, userId);

    if (!member) {
      throw new ForbiddenException(
        'You are not a member of this chat.',
      );
    }
  }
}