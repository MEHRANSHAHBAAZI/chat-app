import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { ChatController } from './controllers/chat/chat.controller';
import { ChatService } from './services/chat.service';
import { PrismaService } from './services/prisma.service';
import { ChatResolver } from './resolvers/chat/chat.resolver';

@Module({
  imports: [
    ConfigModule.forRoot(),
  ],
  controllers: [ChatController],
  providers: [
    ChatService,
    PrismaService,
    ChatResolver,
  ],
})
export class ChatModule {}