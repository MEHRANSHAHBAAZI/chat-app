import { PrismaService } from './prisma.service';
import { Prisma } from '../../generated/prisma/client';
import { ChatMembershipService } from './chat-membership.service';
import { CreateChatInput } from '../models/graphql-model/chat-graphql-model';
import {
  BadRequestException,
  NotFoundException,
  Injectable,
} from '@nestjs/common';

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly chatMembershipService: ChatMembershipService,
  ) {}

  private async getNextSequenceNumber(
    tx: Prisma.TransactionClient,
    chatId: number
  ): Promise<number> {
    const counter = await tx.chatMessageCounter.upsert({
        where: { chatId },
        create: {
        chatId,
        lastSequence: 1,
      },
      update: {
        lastSequence: { increment: 1 },
      },
    });

    return counter.lastSequence;
  }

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

  async sendMessage(
    chatId: number,
    userId: number,
    content: string,
    clientMessageId: string,
  ) {
    const normalizedContent = content.trim();
    if (!normalizedContent) {
      throw new BadRequestException('Message content cannot be empty');
    }
    if (normalizedContent.length > 4000) {
      throw new BadRequestException(
        'Message content cannot exceed 4000 characters',
      );
    }
    const chat = await this.prisma.chat.findUnique({
      where: { id: chatId },
      select: { id: true },
    });
    if (!chat) {
      throw new NotFoundException('Chat not found');
    }
    await this.chatMembershipService.requireMembership(chatId, userId);

    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        SELECT pg_advisory_xact_lock(
          hashtext(${`${chatId}:${userId}:${clientMessageId}`})::bigint
        )
      `;
      const existingMessage = await tx.message.findUnique({
        where: {
          chatId_senderId_clientMessageId: {
            chatId,
            senderId: userId,
            clientMessageId,
          },
        },
      });

      if (existingMessage) {
        return existingMessage;
      }

      const sequenceNumber = await this.getNextSequenceNumber(tx, chatId);

      return tx.message.create({
        data: {
          chatId,
          senderId: userId,
          content: normalizedContent,
          clientMessageId,
          sequenceNumber,
        },
      });
    });
  }
}
