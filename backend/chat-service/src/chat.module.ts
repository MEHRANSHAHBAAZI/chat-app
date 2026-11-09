import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { ChatController } from './controllers/chat/chat.controller';
import { ChatService } from './services/chat.service';
import { PrismaService } from './services/prisma.service';
import { ChatResolver } from './resolvers/chat/chat.resolver';
import { JwtStrategy } from './auth/jwt.strategy';
import { ChatMembershipService } from './services/chat-membership.service';
import { ChatEventPublisher } from './events/chat-event.publisher';
import { ChatEventSubscriber } from './events/chat-event.subscriber';
import { chatPubSubProvider } from './events/chat-pubsub.provider';
import { JwtModule } from '@nestjs/jwt';

@Module({
  imports: [
    ConfigModule.forRoot(),
    PassportModule.register({
      defaultStrategy: 'jwt',
    }),
    JwtModule.register({
      secret: process.env.JWT_SECRET,
    }),
  ],

  controllers: [ChatController],

  providers: [
    ChatService,
    ChatMembershipService,
    PrismaService,
    ChatResolver,
    JwtStrategy,
    ChatEventPublisher,
    ChatEventSubscriber,
    chatPubSubProvider,
  ],
  exports:[
    JwtModule
  ]
})
export class ChatModule {}
