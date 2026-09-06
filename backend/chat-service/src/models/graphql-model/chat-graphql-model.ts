import { Field, ID, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { ChatType } from '../chat-model/chat-model';

registerEnumType(ChatType, {
  name: 'ChatType',
});

@ObjectType()
export class ChatGraphQLType {
  @Field(() => ID)
  id!: number;

  @Field(() => ChatType)
  type!: ChatType;

  @Field()
  createdAt!: Date;

  @Field()
  updatedAt!: Date;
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