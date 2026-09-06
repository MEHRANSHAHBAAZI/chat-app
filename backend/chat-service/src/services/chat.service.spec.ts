import { Test, TestingModule } from '@nestjs/testing';
import { ChatService } from './chat.service';
import { PrismaService } from './prisma.service';

describe('ChatService', () => {
  let chatService: ChatService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        {
          provide: PrismaService,
          useValue: {},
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
});