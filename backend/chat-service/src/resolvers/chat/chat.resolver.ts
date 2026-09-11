import { Query, Resolver } from '@nestjs/graphql';

import { ChatGraphQLType } from '../../models/graphql-model/chat-graphql-model';

@Resolver(() => ChatGraphQLType)
export class ChatResolver {
  @Query(() => String)
  health(): string {
    return '200 ok';
  }
}