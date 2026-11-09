import { Test, TestingModule } from '@nestjs/testing';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { ChatMembershipService } from './chat-membership.service';
import { PrismaService } from './prisma.service';

describe('ChatMembershipService', () => {
  let membershipService: ChatMembershipService;

  const prismaMock = {
    chat: {
      findUnique: jest.fn(),
    },
    chatMember: {
      findUnique: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatMembershipService,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
      ],
    }).compile();

    membershipService = module.get<ChatMembershipService>(
      ChatMembershipService,
    );
  });

  describe('addMember', () => {
    it('should add a user to an existing chat', async () => {
      const chat = {
        id: 1,
        name: 'Test Chat',
      };

      const member = {
        id: 1,
        chatId: 1,
        userId: 16,
        joinedAt: new Date(),
      };

      prismaMock.chat.findUnique.mockResolvedValue(chat);
      prismaMock.chatMember.findUnique.mockResolvedValue(null);
      prismaMock.chatMember.create.mockResolvedValue(member);

      const result = await membershipService.addMember(1, 16);

      expect(prismaMock.chat.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
      });

      expect(prismaMock.chatMember.findUnique).toHaveBeenCalledWith({
        where: {
          chatId_userId: {
            chatId: 1,
            userId: 16,
          },
        },
      });

      expect(prismaMock.chatMember.create).toHaveBeenCalledWith({
        data: {
          chatId: 1,
          userId: 16,
        },
      });

      expect(result).toEqual(member);
    });

    it('should reject adding a user who is already a member', async () => {
      prismaMock.chat.findUnique.mockResolvedValue({
        id: 1,
        name: 'Test Chat',
      });

      prismaMock.chatMember.findUnique.mockResolvedValue({
        id: 1,
        chatId: 1,
        userId: 16,
        joinedAt: new Date(),
      });

      await expect(
        membershipService.addMember(1, 16),
      ).rejects.toThrow(ConflictException);

      expect(prismaMock.chatMember.create).not.toHaveBeenCalled();
    });

    it('should reject adding a member to a chat that does not exist', async () => {
      prismaMock.chat.findUnique.mockResolvedValue(null);

      await expect(
        membershipService.addMember(999, 16),
      ).rejects.toThrow(NotFoundException);

      expect(prismaMock.chatMember.findUnique).not.toHaveBeenCalled();
      expect(prismaMock.chatMember.create).not.toHaveBeenCalled();
    });
  });

  describe('isMember', () => {
    it('should return true when the user is a member', async () => {
      prismaMock.chatMember.findUnique.mockResolvedValue({
        id: 1,
        chatId: 1,
        userId: 16,
        joinedAt: new Date(),
      });

      const result = await membershipService.isMember(1, 16);

      expect(result).toBe(true);
    });

    it('should return false when the user is not a member', async () => {
      prismaMock.chatMember.findUnique.mockResolvedValue(null);

      const result = await membershipService.isMember(1, 16);

      expect(result).toBe(false);
    });
  });

  describe('requireMembership', () => {
    it('should allow a member to continue', async () => {
      prismaMock.chatMember.findUnique.mockResolvedValue({
        id: 1,
        chatId: 1,
        userId: 16,
        joinedAt: new Date(),
      });

      await expect(
        membershipService.requireMembership(1, 16),
      ).resolves.toBeUndefined();
    });

    it('should reject a non-member', async () => {
      prismaMock.chatMember.findUnique.mockResolvedValue(null);

      await expect(
        membershipService.requireMembership(1, 16),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('removeMember', () => {
    it('should remove an existing member', async () => {
      const member = {
        id: 1,
        chatId: 1,
        userId: 16,
        joinedAt: new Date(),
      };

      prismaMock.chatMember.findUnique.mockResolvedValue(member);
      prismaMock.chatMember.delete.mockResolvedValue(member);

      const result = await membershipService.removeMember(1, 16);

      expect(prismaMock.chatMember.delete).toHaveBeenCalledWith({
        where: {
          chatId_userId: {
            chatId: 1,
            userId: 16,
          },
        },
      });

      expect(result).toEqual(member);
    });

    it('should reject removing a user who is not a member', async () => {
      prismaMock.chatMember.findUnique.mockResolvedValue(null);

      await expect(
        membershipService.removeMember(1, 16),
      ).rejects.toThrow(NotFoundException);

      expect(prismaMock.chatMember.delete).not.toHaveBeenCalled();
    });
  });

  describe('getMembers', () => {
    it('should return all members of an existing chat', async () => {
      const members = [
        {
          id: 1,
          chatId: 1,
          userId: 16,
          joinedAt: new Date(),
        },
        {
          id: 2,
          chatId: 1,
          userId: 5,
          joinedAt: new Date(),
        },
      ];

      prismaMock.chat.findUnique.mockResolvedValue({
        id: 1,
        name: 'Test Chat',
      });

      prismaMock.chatMember.findMany.mockResolvedValue(members);

      const result = await membershipService.getMembers(1);

      expect(prismaMock.chatMember.findMany).toHaveBeenCalledWith({
        where: { chatId: 1 },
        orderBy: { joinedAt: 'asc' },
      });

      expect(result).toEqual(members);
    });

    it('should reject getting members for a chat that does not exist', async () => {
      prismaMock.chat.findUnique.mockResolvedValue(null);

      await expect(
        membershipService.getMembers(999),
      ).rejects.toThrow(NotFoundException);

      expect(prismaMock.chatMember.findMany).not.toHaveBeenCalled();
    });
  });
});
