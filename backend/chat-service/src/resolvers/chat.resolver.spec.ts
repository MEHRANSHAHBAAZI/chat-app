
import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';

jest.mock('../auth/jwt.guard', () => ({
  JwtAuthGuard: class MockJwtAuthGuard {},
}));

import { CHAT_PUB_SUB } from '../events/chat-pubsub.provider';
import { ChatResolver } from './chat/chat.resolver';
import { ChatService } from '../services/chat.service';
import { ChatMembershipService } from '../services/chat-membership.service';

describe('ChatResolver', () => {
  let chatResolver: ChatResolver;

  const chatServiceMock = {
    getMyChats: jest.fn(),
    getChatMessages: jest.fn(),
    createChat: jest.fn(),
    markChatRead: jest.fn(),
  };

  const chatMembershipServiceMock = {
    requireMembership: jest.fn(),
  };

  const pubSubMock = {
    publish: jest.fn(),
    asyncIterableIterator: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    chatMembershipServiceMock.requireMembership.mockResolvedValue(undefined);
    pubSubMock.publish.mockResolvedValue(undefined);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatResolver,
        {
          provide: ChatService,
          useValue: chatServiceMock,
        },
        {
          provide: ChatMembershipService,
          useValue: chatMembershipServiceMock,
        },
        {
          provide: CHAT_PUB_SUB,
          useValue: pubSubMock,
        },
      ],
    }).compile();

    chatResolver = module.get<ChatResolver>(ChatResolver);
  });

  describe('myChats', () => {
    it('should get the current user id from JWT and return their chats', async () => {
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

      chatServiceMock.getMyChats.mockResolvedValue(chats);

      const context = {
        req: {
          user: {
            userId: 16,
          },
        },
      };

      const result = await chatResolver.myChats(context);

      expect(chatServiceMock.getMyChats).toHaveBeenCalledWith(16);
      expect(result).toEqual(chats);
    });

    it('should not allow the client to provide a different userId', async () => {
      const chats = [
        {
          id: 1,
          name: 'User Chat',
          type: 'GROUP',
          creatorId: 16,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      chatServiceMock.getMyChats.mockResolvedValue(chats);

      const context = {
        req: {
          user: {
            userId: 16,
          },
        },
      };

      await chatResolver.myChats(context);

      expect(chatServiceMock.getMyChats).toHaveBeenCalledWith(16);
      expect(chatServiceMock.getMyChats).not.toHaveBeenCalledWith(5);
    });

    it('should return an empty array when the current user has no chats', async () => {
      chatServiceMock.getMyChats.mockResolvedValue([]);

      const context = {
        req: {
          user: {
            userId: 99,
          },
        },
      };

      const result = await chatResolver.myChats(context);

      expect(chatServiceMock.getMyChats).toHaveBeenCalledWith(99);
      expect(result).toEqual([]);
    });
  });

  describe('chatMessages', () => {
    it('should get the current user id from JWT and return chat messages', async () => {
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

      chatServiceMock.getChatMessages.mockResolvedValue(messages);

      const context = {
        req: {
          user: {
            userId: 16,
          },
        },
      };

      const result = await chatResolver.chatMessages(14, context);

      expect(chatServiceMock.getChatMessages).toHaveBeenCalledWith(14, 16);
      expect(result).toEqual(messages);
    });

    describe('markChatRead', () => {
      it('uses the authenticated user when marking a chat read', async () => {
        chatServiceMock.markChatRead.mockResolvedValue(undefined);

        const result = await chatResolver.markChatRead(14, 7, {
          req: { user: { userId: 16 } },
        });

        expect(chatServiceMock.markChatRead).toHaveBeenCalledWith(14, 16, 7);
        expect(result).toBe(true);
      });
    });

    it('should use the userId from JWT, not a client-provided userId', async () => {
      chatServiceMock.getChatMessages.mockResolvedValue([]);

      const context = {
        req: {
          user: {
            userId: 16,
          },
        },
      };

      await chatResolver.chatMessages(14, context);

      expect(chatServiceMock.getChatMessages).toHaveBeenCalledWith(14, 16);
      expect(chatServiceMock.getChatMessages).not.toHaveBeenCalledWith(
        14,
        5,
      );
    });

    it('should return an empty array when the chat has no messages', async () => {
      chatServiceMock.getChatMessages.mockResolvedValue([]);

      const context = {
        req: {
          user: {
            userId: 16,
          },
        },
      };

      const result = await chatResolver.chatMessages(14, context);

      expect(chatServiceMock.getChatMessages).toHaveBeenCalledWith(14, 16);
      expect(result).toEqual([]);
    });
  });

  describe('messageCreated', () => {
    it('should allow an authenticated chat member to subscribe', async () => {
      const iterator = {} as ReturnType<
        typeof pubSubMock.asyncIterableIterator
      >;

      pubSubMock.asyncIterableIterator.mockReturnValue(iterator);

      const context = {
        user: {
          userId: 16,
        },
      };

      const result = await chatResolver.messageCreated(14, context);

      expect(chatMembershipServiceMock.requireMembership)
        .toHaveBeenCalledWith(14, 16);

      expect(pubSubMock.asyncIterableIterator)
        .toHaveBeenCalledWith('chat.14.messageCreated');

      expect(result).toBe(iterator);
    });

    it('should reject an unauthenticated user', async () => {
      await expect(
        chatResolver.messageCreated(14, { user: undefined }),
      ).rejects.toThrow(UnauthorizedException);

      expect(chatMembershipServiceMock.requireMembership)
        .not.toHaveBeenCalled();

      expect(pubSubMock.asyncIterableIterator)
        .not.toHaveBeenCalled();
    });

    it('should reject a user who is not a chat member', async () => {
      chatMembershipServiceMock.requireMembership.mockRejectedValueOnce(
        new ForbiddenException('You are not a member of this chat.'),
      );

      await expect(
        chatResolver.messageCreated(14, {
          user: { userId: 16 },
        }),
      ).rejects.toThrow(ForbiddenException);

      expect(chatMembershipServiceMock.requireMembership)
        .toHaveBeenCalledWith(14, 16);

      expect(pubSubMock.asyncIterableIterator)
        .not.toHaveBeenCalled();
    });

    describe('user notifications', () => {
      it('subscribes authenticated users to new chat notifications', async () => {
        const iterator = {} as ReturnType<
          typeof pubSubMock.asyncIterableIterator
        >;
        pubSubMock.asyncIterableIterator.mockReturnValue(iterator);

        const result = await chatResolver.chatCreated({
          user: { userId: 16 },
        });

        expect(pubSubMock.asyncIterableIterator).toHaveBeenCalledWith(
          'user.16.chatCreated',
        );
        expect(result).toBe(iterator);
      });

      it('subscribes authenticated users to their message notifications', async () => {
        const iterator = {} as ReturnType<
          typeof pubSubMock.asyncIterableIterator
        >;
        pubSubMock.asyncIterableIterator.mockReturnValue(iterator);

        const result = await chatResolver.userMessageCreated({
          user: { userId: 16 },
        });

        expect(pubSubMock.asyncIterableIterator).toHaveBeenCalledWith(
          'user.16.messageCreated',
        );
        expect(result).toBe(iterator);
      });

      it('rejects unauthenticated notification subscriptions', async () => {
        await expect(
          chatResolver.chatCreated({ user: undefined }),
        ).rejects.toThrow(UnauthorizedException);
        await expect(
          chatResolver.userMessageCreated({ user: undefined }),
        ).rejects.toThrow(UnauthorizedException);
      });
    });
  });
});
