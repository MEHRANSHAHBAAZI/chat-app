import { ChatService } from './chat.service';
import { ChatMembershipService } from './chat-membership.service';
import { PrismaService } from './prisma.service';
import { ChatEventPublisher } from '../events/chat-event.publisher';

describe('ChatService - Integration', () => {
  let prisma: PrismaService;
  let chatService: ChatService;

  const chatMembershipService = {} as ChatMembershipService;

  const chatEventPublisher = {} as ChatEventPublisher;

  const userA = 900001;
  const userB = 900002;
  const userC = 900003;

  beforeAll(async () => {
    prisma = new PrismaService();
    await prisma.$connect();

    chatService = new ChatService(
      prisma,
      chatMembershipService,
      chatEventPublisher,
    );
  });

  afterEach(async () => {
    await prisma.message.deleteMany({
      where: {
        chat: {
          creatorId: {
            in: [userA, userB, userC],
          },
        },
      },
    });

    await prisma.chatMember.deleteMany({
      where: {
        userId: {
          in: [userA, userB, userC],
        },
      },
    });

    await prisma.chat.deleteMany({
      where: {
        creatorId: {
          in: [userA, userB, userC],
        },
      },
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('getMyChats', () => {
    it('should return multiple chats belonging to the current user', async () => {
      const chat1 = await prisma.chat.create({
        data: {
          name: 'User A Chat 1',
          type: 'GROUP',
          creatorId: userA,
        },
      });

      const chat2 = await prisma.chat.create({
        data: {
          name: 'User A Chat 2',
          type: 'DIRECT',
          creatorId: userA,
        },
      });

      await prisma.chatMember.createMany({
        data: [
          {
            chatId: chat1.id,
            userId: userA,
          },
          {
            chatId: chat2.id,
            userId: userA,
          },
        ],
      });

      const result = await chatService.getMyChats(userA);

      expect(result).toHaveLength(2);
      expect(result.map((chat) => chat.id)).toEqual(
        expect.arrayContaining([chat1.id, chat2.id]),
      );
    });

    it('should hide an empty chat from recipients until its first message', async () => {
      const chat = await prisma.chat.create({
        data: {
          name: 'New Direct Chat',
          type: 'DIRECT',
          creatorId: userA,
        },
      });

      await prisma.chatMember.createMany({
        data: [
          { chatId: chat.id, userId: userA },
          { chatId: chat.id, userId: userB },
        ],
      });

      expect(await chatService.getMyChats(userA)).toHaveLength(1);
      expect(await chatService.getMyChats(userB)).toEqual([]);

      await prisma.message.create({
        data: {
          chatId: chat.id,
          senderId: userA,
          content: 'First message',
          sequenceNumber: 1,
          clientMessageId: 'first-message',
        },
      });

      const recipientChats = await chatService.getMyChats(userB);
      expect(recipientChats).toHaveLength(1);
      expect(recipientChats[0]).toMatchObject({
        id: chat.id,
        unreadCount: 1,
      });
    });

    it('should return an empty array when the user has no chats', async () => {
      const result = await chatService.getMyChats(userC);

      expect(result).toEqual([]);
    });

    it('should not return chats belonging only to another user', async () => {
      const userAChat = await prisma.chat.create({
        data: {
          name: 'User A Chat',
          type: 'GROUP',
          creatorId: userA,
        },
      });

      const userBChat = await prisma.chat.create({
        data: {
          name: 'User B Chat',
          type: 'GROUP',
          creatorId: userB,
        },
      });

      await prisma.chatMember.createMany({
        data: [
          {
            chatId: userAChat.id,
            userId: userA,
          },
          {
            chatId: userBChat.id,
            userId: userB,
          },
        ],
      });

      const result = await chatService.getMyChats(userA);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(userAChat.id);
      expect(result[0].id).not.toBe(userBChat.id);
    });

    it('should return chats ordered by updatedAt descending', async () => {
      const olderChat = await prisma.chat.create({
        data: {
          name: 'Older Chat',
          type: 'GROUP',
          creatorId: userA,
          updatedAt: new Date('2026-09-20T10:00:00Z'),
        },
      });

      const newerChat = await prisma.chat.create({
        data: {
          name: 'Newer Chat',
          type: 'GROUP',
          creatorId: userA,
          updatedAt: new Date('2026-09-21T10:00:00Z'),
        },
      });

      await prisma.chatMember.createMany({
        data: [
          {
            chatId: olderChat.id,
            userId: userA,
          },
          {
            chatId: newerChat.id,
            userId: userA,
          },
        ],
      });

      const result = await chatService.getMyChats(userA);

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe(newerChat.id);
      expect(result[1].id).toBe(olderChat.id);
    });
  });
});
