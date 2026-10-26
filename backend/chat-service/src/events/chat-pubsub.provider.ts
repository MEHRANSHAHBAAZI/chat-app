import { PubSub } from 'graphql-subscriptions';

export const CHAT_PUB_SUB = 'CHAT_PUB_SUB';

export const chatPubSubProvider = {
  provide: CHAT_PUB_SUB,
  useFactory: () => new PubSub(),
};
