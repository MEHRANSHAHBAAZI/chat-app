import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { RedisModule } from './redis/redis.module';
import {
  ApolloDriver,
  ApolloDriverConfig,
} from '@nestjs/apollo';
import { ConfigModule } from '@nestjs/config';
import { ChatModule } from './chat.module';
import { formattedError } from './utilities/utils';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: '../.env',
      isGlobal: true,
    }),

    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      formatError: formattedError,
      subscriptions: {
        'graphql-ws': true,
      },
    }),

    ChatModule,
    RedisModule,
  ],
})
export class AppModule {}
