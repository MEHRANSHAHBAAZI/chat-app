import { Test, TestingModule } from '@nestjs/testing';

import { ChatService } from './chat.service';
import { ChatMembershipService } from './chat-membership.service';
import { PrismaService } from './prisma.service';

describe('ChatService', () => {
  let chatService: ChatService;

  const prismaMock = {
    chat: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    message: {
      findMany: jest.fn(),
    },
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
      ],
    }).compile();

    chatService = module.get<ChatService>(ChatService);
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
});
