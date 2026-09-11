import { Test, TestingModule } from '@nestjs/testing';
import { ChatController } from './chat.controller';
import { ChatService } from '../../services/chat.service';

jest.mock('../../services/chat.service', () => ({
  ChatService: class ChatService {},
}));

describe('ChatController', () => {
  let chatController: ChatController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [ChatController],
      providers: [
        {
          provide: ChatService,
          useValue: {
            health: jest.fn().mockReturnValue({ status: 200 }),
          },
        },
      ],
    }).compile();

    chatController = app.get<ChatController>(ChatController);
  });

  it('should return the health status', () => {
    const actualStatus = chatController.health();
    const expectedStatus = { status: 200 };
    expect(actualStatus).toEqual(expectedStatus);
  });
});
