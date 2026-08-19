import { Resolver, Query } from '@nestjs/graphql';
import { UserType } from '../models/graphql-model/user-graphql-model';
import { UserService } from '../services/user.service';

@Resolver(() => UserType)
export class UserResolver {
  constructor(private readonly userService: UserService) {}

  @Query(() => [UserType])
  async getUsers(): Promise<UserType[]> {
    return this.userService.findAll();
  }
}