import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';

import { ChatController } from './controllers/chat/chat.controller';
import { ChatService } from './services/chat.service';
import { PrismaService } from './services/prisma.service';
import { ChatResolver } from './resolvers/chat/chat.resolver';
import { JwtStrategy } from './auth/jwt.strategy';
import { ChatMembershipService } from './services/chat-membership.service';

@Module({
  imports: [
    ConfigModule.forRoot(),
    PassportModule.register({
      defaultStrategy: 'jwt',
    }),
  ],

  controllers: [ChatController],

  providers: [
    ChatService,
    ChatMembershipService,
    PrismaService,
    ChatResolver,
    JwtStrategy,
  ],
})
export class ChatModule {}
