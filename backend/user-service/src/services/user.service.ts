import { ConflictException, Injectable, NotFoundException} from '@nestjs/common';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/client';
import { PrismaService } from './prisma.service';
import { CreateUserInput, UpdateUserInput, UserType } from 'src/models/graphql-model/user-graphql-model';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UserService {
  async updateUser(
    id: number,
    input: UpdateUserInput,
    ): Promise<UserType> {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException(
        `User with id ${id} was not found.`,
      );
    }

    try {
      const hashedPassword = input.password
        ? await bcrypt.hash(input.password, 12)
        : undefined;

      return await this.prisma.user.update({
        where: { id },
        data: {
          username: input.username,
          displayName: input.displayName,
          email: input.email,
          ...(hashedPassword && {
            password: hashedPassword,
          }),
        },
        select: {
          id: true,
          username: true,
          displayName: true,
          email: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    } catch (error) {
      if (
        error instanceof PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'A user with this email already exists.',
        );
      }

      throw error;
    }
  }
  async deleteUser(id: number): Promise<UserType> {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException(
        `User with id ${id} was not found.`,
      );
    }

    return this.prisma.user.delete({
      where: { id },
      select: {
        id: true,
        username: true,
        displayName: true,
        email: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }


  constructor(private readonly prisma: PrismaService) {}

  health() {
    return { status: 200 };
  }

  async getUsers() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        username: true,
        displayName: true,
        email: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async getUserById(id: number) {
    const user = await this.prisma.user.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        username: true,
        displayName: true,
        email: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException(
        `User with id ${id} was not found.`,
      );
    }

    return user;
  }

  async createUser(input: CreateUserInput) {
    try {
      const hashedPassword = await bcrypt.hash(input.password, 12);

      return await this.prisma.user.create({
        data: {
          username: input.username,
          displayName: input.displayName,
          email: input.email,
          password: hashedPassword,
        },
        select: {
          id: true,
          username: true,
          displayName: true,
          email: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    } catch (error) {
      if (
        error instanceof PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'A user with this email already exists.',
        );
      }

      throw error;
    }
  }
}