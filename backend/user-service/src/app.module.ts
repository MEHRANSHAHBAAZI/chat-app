import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import {
  ApolloDriver,
  ApolloDriverConfig,
} from '@nestjs/apollo';
import { ConfigModule } from '@nestjs/config';
import { UserModule } from './user.module';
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
    }),

    UserModule,
  ],
})
export class AppModule {}
