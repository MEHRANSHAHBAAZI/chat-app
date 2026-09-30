import { UseGuards } from '@nestjs/common';
import {
  Args,
  Context,
  Mutation,
  Query,
  Resolver,
} from '@nestjs/graphql';

import { JwtAuthGuard } from '../../auth/jwt.guard';
import {
  ChatGraphQLType,
  CreateChatInput,
} from '../../models/graphql-model/chat-graphql-model';
import { ChatService } from '../../services/chat.service';

@Resolver(() => ChatGraphQLType)
export class ChatResolver {
  constructor(private readonly chatService: ChatService) {}

  @Query(() => String)
  health(): string {
    return '200 ok';
  }

  @Query(() => [ChatGraphQLType])
  @UseGuards(JwtAuthGuard)
  async myChats(
    @Context() context: any,
  ): Promise<ChatGraphQLType[]> {
    const userId = context.req.user.userId;

    const chats = await this.chatService.getMyChats(userId);

    return chats.map((chat) => ({
      ...chat,
      type: chat.type as unknown as ChatGraphQLType['type'],
    }));
  }

  @Mutation(() => ChatGraphQLType)
  @UseGuards(JwtAuthGuard)
  async createChat(
    @Args('input') input: CreateChatInput,
    @Context() context: any,
  ): Promise<ChatGraphQLType> {
    const userId = context.req.user.userId;

    const chat = await this.chatService.createChat(userId, input);

    return {
      ...chat,
      type: chat.type as unknown as ChatGraphQLType['type'],
    };
  }
}
