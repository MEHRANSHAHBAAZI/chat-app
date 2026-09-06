import { Controller, Get } from '@nestjs/common';
import { ChatService } from '../../services/chat.service';

@Controller()
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get()
  health() {
    return this.chatService.health();
  }
}
