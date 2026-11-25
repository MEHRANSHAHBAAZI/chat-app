import { Test, TestingModule } from '@nestjs/testing';
import { ChatService } from './chat.service';
import { ChatMembershipService } from './chat-membership.service';
import { PrismaService } from './prisma.service';
import { ChatEventPublisher } from '../events/chat-event.publisher';

describe('ChatService', () => {
  let chatService: ChatService;

  const prismaMock = {
    chat: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
    },
    message: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const chatEventPublisherMock = {
    publishMessageCreated: jest.fn().mockResolvedValue(undefined),
  };

  const chatMembershipServiceMock = {
    addMember: jest.fn(),
    requireMembership: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
        {
          provide: ChatMembershipService,
          useValue: chatMembershipServiceMock,
        },
        {
          provide: ChatEventPublisher,
          useValue: chatEventPublisherMock,
        }
      ],
    }).compile();

    chatService = module.get<ChatService>(ChatService);


    prismaMock.$transaction.mockImplementation(
      (callback: (tx: any) => Promise<any>) =>
        callback({
          $executeRaw: jest.fn().mockResolvedValue(1),
          chatMessageCounter: {
            upsert: jest.fn().mockResolvedValue({
              chatId: 14,
              lastSequence: 1,
            }),
        },
        message: {
          findUnique: jest.fn().mockResolvedValue(null),
          create: jest.fn(),
        },
      }),
    );
  });

  it('should return the health status', () => {
    expect(chatService.health()).toEqual({
      status: 200,
    });
  });

  describe('createChat', () => {
    it('should create a chat and add the creator and requested users as members', async () => {
      const chat = {
        id: 1,
        name: 'Test Chat',
        type: 'GROUP',
        creatorId: 16,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      prismaMock.chat.create.mockResolvedValue(chat);
      chatMembershipServiceMock.addMember.mockResolvedValue({});

      const input = {
        name: 'Test Chat',
        type: 'GROUP',
        userIds: [1, 5],
      } as any;

      const result = await chatService.createChat(16, input);

      expect(prismaMock.chat.create).toHaveBeenCalledWith({
        data: {
          name: 'Test Chat',
          type: 'GROUP',
          creatorId: 16,
        },
      });

      expect(
        chatMembershipServiceMock.addMember,
      ).toHaveBeenCalledTimes(3);

      expect(
        chatMembershipServiceMock.addMember,
      ).toHaveBeenNthCalledWith(1, 1, 16);

      expect(
        chatMembershipServiceMock.addMember,
      ).toHaveBeenNthCalledWith(2, 1, 1);

      expect(
        chatMembershipServiceMock.addMember,
      ).toHaveBeenNthCalledWith(3, 1, 5);

      expect(result).toEqual(chat);
    });

    it('should not add the creator twice when the creator is included in userIds', async () => {
      const chat = {
        id: 2,
        name: 'Test Chat',
        type: 'GROUP',
        creatorId: 16,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      prismaMock.chat.create.mockResolvedValue(chat);
      chatMembershipServiceMock.addMember.mockResolvedValue({});

      const input = {
        name: 'Test Chat',
        type: 'GROUP',
        userIds: [16, 1, 5],
      } as any;

      await chatService.createChat(16, input);

      expect(
        chatMembershipServiceMock.addMember,
      ).toHaveBeenCalledTimes(3);

      expect(
        chatMembershipServiceMock.addMember,
      ).toHaveBeenNthCalledWith(1, 2, 16);

      expect(
        chatMembershipServiceMock.addMember,
      ).toHaveBeenNthCalledWith(2, 2, 1);

      expect(
        chatMembershipServiceMock.addMember,
      ).toHaveBeenNthCalledWith(3, 2, 5);
    });
  });

  describe('getMyChats', () => {
    it('should return multiple chats belonging to the current user', async () => {
      const chats = [
        {
          id: 2,
          name: 'Second Chat',
          type: 'GROUP',
          creatorId: 5,
          createdAt: new Date('2026-09-20T10:00:00Z'),
          updatedAt: new Date('2026-09-21T10:00:00Z'),
        },
        {
          id: 1,
          name: 'First Chat',
          type: 'DIRECT',
          creatorId: 16,
          createdAt: new Date('2026-09-19T10:00:00Z'),
          updatedAt: new Date('2026-09-20T10:00:00Z'),
        },
      ];

      prismaMock.chat.findMany.mockResolvedValue(chats);

      const result = await chatService.getMyChats(16);

      expect(prismaMock.chat.findMany).toHaveBeenCalledWith({
        where: {
          members: {
            some: {
              userId: 16,
            },
          },
        },
        include: {
          members: true,
        },
        orderBy: {
          updatedAt: 'desc',
        },
      });

      expect(result).toEqual(chats);
    });

    it('should return an empty array when the user has no chats', async () => {
      prismaMock.chat.findMany.mockResolvedValue([]);

      const result = await chatService.getMyChats(99);

      expect(prismaMock.chat.findMany).toHaveBeenCalledWith({
        where: {
          members: {
            some: {
              userId: 99,
            },
          },
        },
        include: {
          members: true,
        },
        orderBy: {
          updatedAt: 'desc',
        },
      });

      expect(result).toEqual([]);
    });

    it('should only query chats belonging to the requested user', async () => {
      prismaMock.chat.findMany.mockResolvedValue([]);

      await chatService.getMyChats(16);

      expect(prismaMock.chat.findMany).toHaveBeenCalledWith({
        where: {
          members: {
            some: {
              userId: 16,
            },
          },
        },
        include: {
          members: true,
        },
        orderBy: {
          updatedAt: 'desc',
        },
      });

      expect(prismaMock.chat.findMany).not.toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            userId: expect.any(Number),
          }),
        }),
      );
    });
  });

  describe('getChatMessages', () => {
    it('should return chat messages in sequence order for a member', async () => {
      const messages = [
        {
          id: 1,
          chatId: 14,
          senderId: 16,
          content: 'Hello',
          sequenceNumber: 1,
          createdAt: new Date('2026-09-30T10:00:00Z'),
        },
        {
          id: 2,
          chatId: 14,
          senderId: 17,
          content: 'Hi',
          sequenceNumber: 2,
          createdAt: new Date('2026-09-30T10:01:00Z'),
        },
      ];

      chatMembershipServiceMock.requireMembership.mockResolvedValue(
        undefined,
      );

      prismaMock.message.findMany.mockResolvedValue(messages);

      const result = await chatService.getChatMessages(14, 16);

      expect(
        chatMembershipServiceMock.requireMembership,
      ).toHaveBeenCalledWith(14, 16);

      expect(prismaMock.message.findMany).toHaveBeenCalledWith({
        where: {
          chatId: 14,
        },
        orderBy: {
          sequenceNumber: 'asc',
        },
      });

      expect(result).toEqual(messages);
    });

    it('should not return messages when the user is not a member', async () => {
      const error = new Error('You are not a member of this chat.');

      chatMembershipServiceMock.requireMembership.mockRejectedValue(error);

      await expect(
        chatService.getChatMessages(14, 5),
      ).rejects.toThrow('You are not a member of this chat.');

      expect(
        chatMembershipServiceMock.requireMembership,
      ).toHaveBeenCalledWith(14, 5);

      expect(prismaMock.message.findMany).not.toHaveBeenCalled();
    });
  });


  describe('sendMessage', () => {
    it('should create a message for a chat member', async () => {
      const message = {
        id: 1,
        chatId: 14,
        senderId: 16,
        content: 'Hello',
        clientMessageId: 'client-msg-1',
        sequenceNumber: 1,
        createdAt: new Date(),
      };

      prismaMock.chat.findUnique.mockResolvedValue({ id: 14 });
      chatMembershipServiceMock.requireMembership.mockResolvedValue(undefined);

      // Mock the create operation inside the transaction
      prismaMock.$transaction.mockImplementation(
        (callback: (tx: any) => Promise<any>) =>
          callback({
            $executeRaw: jest.fn().mockResolvedValue(1),
            chatMessageCounter: {
              upsert: jest.fn().mockResolvedValue({
                chatId: 14,
                lastSequence: 1,
              }),
            },
            message: {
              findUnique: jest.fn().mockResolvedValue(null),
              create: jest.fn().mockResolvedValue(message),
            },
          }),
      );

      const result = await chatService.sendMessage(
        14,
        16,
        'Hello',
        'client-msg-1',
      );

      expect(prismaMock.chat.findUnique).toHaveBeenCalledWith({
        where: { id: 14 },
        select: { id: true },
      });

      expect(chatMembershipServiceMock.requireMembership).toHaveBeenCalledWith(
        14,
        16,
      );

      expect(result).toEqual(message);

      expect(chatEventPublisherMock.publishMessageCreated).toHaveBeenCalledWith({
        eventId: `${message.id}-${message.createdAt.getTime()}`,
        eventType: 'message.created',
        chatId: message.chatId,
        occurredAt: expect.any(String),
        message: {
          id: message.id,
          chatId: message.chatId,
          senderId: message.senderId,
          content: message.content,
          sequenceNumber: message.sequenceNumber,
          createdAt: message.createdAt.toISOString(),
        },
      });
    });

    it('should reject empty message content', async () => {
      await expect(
        chatService.sendMessage(14, 16, '   ', 'client-msg-2'),
      ).rejects.toThrow('Message content cannot be empty');

      expect(prismaMock.chat.findUnique).not.toHaveBeenCalled();
      expect(prismaMock.$transaction).not.toHaveBeenCalled();
    });

    it('should reject message content exceeding 4000 characters', async () => {
      const longContent = 'a'.repeat(4001);

      await expect(
        chatService.sendMessage(14, 16, longContent, 'client-msg-3'),
      ).rejects.toThrow('Message content cannot exceed 4000 characters');

      expect(prismaMock.chat.findUnique).not.toHaveBeenCalled();
      expect(prismaMock.$transaction).not.toHaveBeenCalled();
    });

    it('should reject when the chat does not exist', async () => {
      prismaMock.chat.findUnique.mockResolvedValue(null);

      await expect(
        chatService.sendMessage(999, 16, 'Hello', 'client-msg-4'),
      ).rejects.toThrow('Chat not found');

      expect(chatMembershipServiceMock.requireMembership).not.toHaveBeenCalled();
      expect(prismaMock.$transaction).not.toHaveBeenCalled();
    });


    it('should reject when the user is not a member of the chat', async () => {
      prismaMock.chat.findUnique.mockResolvedValue({ id: 14 });

      chatMembershipServiceMock.requireMembership.mockRejectedValue(
        new Error('You are not a member of this chat'),
      );

      await expect(
        chatService.sendMessage(14, 99, 'Hello', 'client-msg-5'),
      ).rejects.toThrow('You are not a member of this chat');

      expect(chatMembershipServiceMock.requireMembership).toHaveBeenCalledWith(
        14,
        99,
      );
      expect(prismaMock.$transaction).not.toHaveBeenCalled();
    });


    it('should return the existing message for a duplicate clientMessageId', async () => {
      const existingMessage = {
        id: 7,
        chatId: 14,
        senderId: 16,
        content: 'Hello',
        clientMessageId: 'client-msg-6',
        sequenceNumber: 1,
        createdAt: new Date(),
      };

      prismaMock.chat.findUnique.mockResolvedValue({ id: 14 });

      chatMembershipServiceMock.requireMembership.mockResolvedValue(undefined);

      prismaMock.$transaction.mockImplementation(
        (callback: (tx: any) => Promise<any>) =>
          callback({
            $executeRaw: jest.fn().mockResolvedValue(1),
            chatMessageCounter: {
              upsert: jest.fn(),
            },
            message: {
              findUnique: jest.fn().mockResolvedValue(existingMessage),
              create: jest.fn(),
            },
          }),
      );

      const result = await chatService.sendMessage(
        14,
        16,
        'Hello',
        'client-msg-6',
      );

      expect(result).toEqual(existingMessage);
      expect(chatEventPublisherMock.publishMessageCreated).not.toHaveBeenCalled();
    });
  });
});
