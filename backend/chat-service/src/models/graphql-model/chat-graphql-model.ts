import { 
  Field,
  ID, 
  Int,
  InputType, 
  ObjectType, 
  registerEnumType,
} from '@nestjs/graphql';
import { ChatType } from '../chat-model/chat-model';

registerEnumType(ChatType, {
  name: 'ChatType',
});

@ObjectType()
export class ChatGraphQLType {
  @Field(() => ID)
  id!: number;

  @Field()
  name!: string;

  @Field(() => ChatType)
  type!: ChatType;

  @Field()
  creatorId!: number;

  @Field()
  createdAt!: Date;

  @Field()
  updatedAt!: Date;

  @Field(() => Int)
  unreadCount!: number;

  @Field(() => [ChatMemberGraphQLType])
  members!: ChatMemberGraphQLType[]
}

@ObjectType()
export class ChatMemberGraphQLType {
  @Field(() => ID)
  id!: number;

  @Field(() => Int)
  chatId!: number;

  @Field(() => Int)
  userId!: number;

  @Field()
  joinedAt!: Date;
}

@ObjectType()
export class MessageGraphQLType {
  @Field(() => ID)
  id!: number;

  @Field(() => Int)
  chatId!: number;

  @Field(() => Int)
  senderId!: number;

  @Field()
  content!: string;

  @Field(() => Int)
  sequenceNumber!: number;

  @Field()
  createdAt!: Date;
}

@InputType()
export class CreateChatInput {
  @Field()
  name!: string;

  @Field(() => ChatType)
  type!: ChatType;

  @Field(() => [Int])
  userIds!: number[];
}

@InputType()
export class SendMessageInput {
  @Field(() => Int)
  chatId!: number;

  @Field()
  content!: string;

  @Field()
  clientMessageId!: string;
}
