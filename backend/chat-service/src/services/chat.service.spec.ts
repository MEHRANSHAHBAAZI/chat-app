import { Test, TestingModule } from '@nestjs/testing';

import { ChatService } from './chat.service';
import { ChatMembershipService } from './chat-membership.service';
import { PrismaService } from './prisma.service';

describe('ChatService', () => {
  let chatService: ChatService;

  const prismaMock = {
    chat: {
      create: jest.fn(),
    },
  };

  const chatMembershipServiceMock = {
    addMember: jest.fn(),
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
});
