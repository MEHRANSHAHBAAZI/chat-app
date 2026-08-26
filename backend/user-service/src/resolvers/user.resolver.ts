import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { UserType, CreateUserInput, UpdateUserInput } from '../models/graphql-model/user-graphql-model';
import { UserService } from '../services/user.service';

@Resolver(() => UserType)
export class UserResolver {
  constructor(private readonly userService: UserService) {}

  @Query(() => [UserType])
  async getUsers(): Promise<UserType[]> {
    return this.userService.getUsers();
  }

  @Query(() => UserType)
  async getUserById(
    @Args('id', { type: () => Int }) id: number):
    Promise<UserType> {
      return this.userService.getUserById(id);
  }

  @Mutation(() => UserType)
  async createUser(
    @Args('input') input: CreateUserInput):
    Promise<UserType> {
      return this.userService.createUser(input);
  }

  @Mutation(() => UserType)
  async updateUser(
    @Args('id', { type: () => Int}) id: number,
    @Args('input') input: UpdateUserInput,
  ): Promise<UserType> {
    return this.userService.updateUser(id, input);
  }

  @Mutation(() => UserType)
  async deleteUser(
    @Args('id', { type: () => Int }) id: number,
  ): Promise<UserType> {
    return this.userService.deleteUser(id);
  }
}