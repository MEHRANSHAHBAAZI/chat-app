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
import { JwtService } from '@nestjs/jwt';
import { createWsOnConnect } from './auth/ws-auth';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: '../.env',
      isGlobal: true,
    }),

    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      imports: [ChatModule],
      inject: [JwtService],

      useFactory: (jwtService: JwtService) => ({
        driver: ApolloDriver,
        autoSchemaFile: true,
        formatError: formattedError,
        context: (context: any) => {
          if (context?.extra) {
            return {
              user: context.extra.user,
            };
          }
          return {
            req: context.req,
            res: context.res,
          };
        },

        subscriptions: {
          'graphql-ws': {
            onConnect: createWsOnConnect(jwtService),
          },
        },
      }),
    }),

    ChatModule,
    RedisModule,
  ],
})
export class AppModule { }
