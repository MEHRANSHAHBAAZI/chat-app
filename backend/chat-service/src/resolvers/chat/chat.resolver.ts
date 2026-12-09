import { UseGuards, Inject, UnauthorizedException } from '@nestjs/common';
import {
  Args,
  Context,
  Int,
  Mutation,
  Query,
  Resolver,
  Subscription,
} from '@nestjs/graphql';
import { PubSub } from 'graphql-subscriptions';
import { CHAT_PUB_SUB } from '../../events/chat-pubsub.provider';
import { JwtAuthGuard } from '../../auth/jwt.guard';
import {
  ChatGraphQLType,
  CreateChatInput,
  MessageGraphQLType,
  SendMessageInput,
} from '../../models/graphql-model/chat-graphql-model';
import { ChatService } from '../../services/chat.service';
import { ChatMembershipService } from '../../services/chat-membership.service';

@Resolver(() => ChatGraphQLType)
export class ChatResolver {
  constructor(
    private readonly chatService: ChatService,
    private readonly chatMembershipService: ChatMembershipService,
    @Inject(CHAT_PUB_SUB) private readonly pubSub: PubSub
  ) { }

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
      type: chat.type as ChatGraphQLType['type'],
    }));
  }

  @Query(() => [MessageGraphQLType])
  @UseGuards(JwtAuthGuard)
  async chatMessages(
    @Args('chatId', { type: () => Number }) chatId: number,
    @Context() context: any,
  ): Promise<MessageGraphQLType[]> {
    const userId = context.req.user.userId;

    return this.chatService.getChatMessages(chatId, userId);
  }

  @Mutation(() => ChatGraphQLType)
  @UseGuards(JwtAuthGuard)
  async createChat(
    @Args('input') input: CreateChatInput,
    @Context() context: any,
  ): Promise<ChatGraphQLType> {
    const userId = context.req.user.userId;

    const chat = await this.chatService.createChat(userId, input)
    const members = await this.chatMembershipService.getMembers(chat.id)

    return {
      ...chat,
      members,
      type: chat.type as ChatGraphQLType['type'],
      unreadCount: 0,
    };
  }

  @Mutation(() => MessageGraphQLType)
  @UseGuards(JwtAuthGuard)
  async sendMessage(
    @Args('input') input: SendMessageInput,
    @Context() context: any,
  ): Promise<MessageGraphQLType> {
    const { chatId, content, clientMessageId } = input;
    const userId = context.req?.user?.userId;

    return this.chatService.sendMessage(
      chatId,
      userId,
      content,
      clientMessageId
    );
  }

  @Mutation(() => Boolean)
  @UseGuards(JwtAuthGuard)
  async markChatRead(
    @Args('chatId', { type: () => Int }) chatId: number,
    @Args('throughSequenceNumber', { type: () => Int })
    throughSequenceNumber: number,
    @Context() context: any,
  ): Promise<boolean> {
    const userId = context.req.user.userId;

    await this.chatService.markChatRead(
      chatId,
      userId,
      throughSequenceNumber,
    );

    return true;
  }

  @Subscription(() => MessageGraphQLType, {
    filter: (payload, variables) =>
      payload.messageCreated.chatId === variables.chatId,
  })
  async messageCreated(
    @Args('chatId', { type: () => Int }) chatId: number,
    @Context() context: any,
  ) {
    const userId = context.user?.userId;

    if (!userId) {
      throw new UnauthorizedException();
    }

    await this.chatMembershipService.requireMembership(chatId, userId);

    return this.pubSub.asyncIterableIterator(
      `chat.${chatId}.messageCreated`,
    );
  }

  @Subscription(() => Int)
  async chatCreated(@Context() context: any) {
    const userId = context.user?.userId;

    if (!userId) {
      throw new UnauthorizedException();
    }

    return this.pubSub.asyncIterableIterator(`user.${userId}.chatCreated`);
  }

  @Subscription(() => MessageGraphQLType)
  async userMessageCreated(@Context() context: any) {
    const userId = context.user?.userId;

    if (!userId) {
      throw new UnauthorizedException();
    }

    return this.pubSub.asyncIterableIterator(
      `user.${userId}.messageCreated`,
    );
  }
}
