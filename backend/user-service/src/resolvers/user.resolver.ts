import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { UserType, CreateUserInput, LoginInput, LoginResponse } from '../models/graphql-model/user-graphql-model';
import { UserService } from '../services/user.service';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt.guard';

@Resolver(() => UserType)
export class UserResolver {
  constructor(private readonly userService: UserService) {}

  @Query(() => [UserType])
  @UseGuards(JwtAuthGuard)
  async getUsers(): Promise<UserType[]> {
    return this.userService.findAll();
  }

  @Mutation(() => UserType)
  async createUser(
    @Args('input') input: CreateUserInput,
  ): Promise<UserType> {
    return this.userService.createUser(input);
  }
  
  @Mutation(() => UserType)
  async updateUser(
    @Args('id') id: number,
    @Args('input') input: CreateUserInput,
  ): Promise<UserType> {
    return this.userService.updateUser(id, input);
  }

  @Mutation(() => UserType)
  async deleteUser(
    @Args('id') id: number,
  ): Promise<UserType> {
    return this.userService.deleteUser(id);
  }

  @Mutation(() => LoginResponse)
  async login(
    @Args('input') input: LoginInput,
  ): Promise<LoginResponse> {
    return this.userService.login(input);
  }
}
