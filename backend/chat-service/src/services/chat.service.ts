import { PrismaService } from './prisma.service';
import { Prisma } from '../../generated/prisma/client';
import { ChatMembershipService } from './chat-membership.service';
import { CreateChatInput } from '../models/graphql-model/chat-graphql-model';
import {
  BadRequestException,
  NotFoundException,
  Injectable,
} from '@nestjs/common';
import { MessageCreatedEvent } from '../events/chat-event.types';
import { ChatEventPublisher } from '../events/chat-event.publisher';

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly chatMembershipService: ChatMembershipService,
    private readonly chatEventPublisher: ChatEventPublisher,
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

    await this.chatEventPublisher.publishChatCreated({
      eventId: `${chat.id}-${chat.createdAt.getTime()}`,
      eventType: 'chat.created',
      chatId: chat.id,
      recipientUserIds: [userId],
      occurredAt: new Date().toISOString(),
    });

    return chat;
  }

  async getMyChats(userId: number) {
    const chats = await this.prisma.chat.findMany({
      where: {
        members: {
          some: {
            userId,
          },
        },
        OR: [
          { creatorId: userId },
          { messages: { some: {} } },
        ],
      },
      include: {
        members: true,
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });

    return Promise.all(
      chats.map(async (chat) => {
        const membership = chat.members.find(
          (member) => member.userId === userId,
        );

        const unreadCount = membership
          ? await this.prisma.message.count({
              where: {
                chatId: chat.id,
                sequenceNumber: {
                  gt: membership.lastReadSequence,
                },
                senderId: {
                  not: userId,
                },
              },
            })
          : 0;

        return {
          ...chat,
          unreadCount,
        };
      }),
    );
  }

  async markChatRead(
    chatId: number,
    userId: number,
    throughSequenceNumber: number,
  ): Promise<void> {
    if (!Number.isSafeInteger(throughSequenceNumber) || throughSequenceNumber < 0) {
      throw new BadRequestException('Read sequence must be a non-negative integer');
    }

    await this.chatMembershipService.requireMembership(chatId, userId);

    if (throughSequenceNumber === 0) {
      return;
    }

    const latestMessage = await this.prisma.message.aggregate({
      where: { chatId },
      _max: { sequenceNumber: true },
    });
    const readSequence = Math.min(
      throughSequenceNumber,
      latestMessage._max.sequenceNumber ?? 0,
    );

    if (readSequence === 0) {
      return;
    }

    await this.prisma.chatMember.updateMany({
      where: {
        chatId,
        userId,
        lastReadSequence: { lt: readSequence },
      },
      data: {
        lastReadSequence: readSequence,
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

    const result = await this.prisma.$transaction(async (tx) => {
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
        return {
          message: existingMessage,
          created: false,
        };
      }

      const sequenceNumber = await this.getNextSequenceNumber(tx, chatId);

      const message = await tx.message.create({
        data: {
          chatId,
          senderId: userId,
          content: normalizedContent,
          clientMessageId,
          sequenceNumber,
        },
      });

      return {
        message,
        created: true,
      };
    });

    if (result.created) {
      const message = result.message;
      const members = await this.chatMembershipService.getMembers(chatId);

      const event: MessageCreatedEvent = {
        eventId: `${message.id}-${message.createdAt.getTime()}`,
        eventType: 'message.created',
        chatId: message.chatId,
        recipientUserIds: members.map((member) => member.userId),
        occurredAt: new Date().toISOString(),
        message: {
          id: message.id,
          chatId: message.chatId,
          senderId: message.senderId,
          content: message.content,
          sequenceNumber: message.sequenceNumber,
          createdAt: message.createdAt.toISOString(),
        },
      };

      await this.chatEventPublisher.publishMessageCreated(event);
    }

    return result.message;
  }
}
