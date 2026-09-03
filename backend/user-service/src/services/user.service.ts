import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { LoginInput, CreateUserInput } from '../models/graphql-model/user-graphql-model';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/client';

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService, private readonly jwtService: JwtService) {}
 
  health() {
    return { status: 200 };
  }

  async createUser(input: CreateUserInput) {
    try{
      const hashedPassword = await bcrypt.hash(input.password, 12);
      return await this.prisma.user.create({
        data: {
          username: input.username,
          displayName: input.displayName,
          email: input.email,
          password: hashedPassword,
        },
      });
    } catch (error){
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

  async login(input: LoginInput) {
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          ...(input.username ? [{ username: input.username }] : []),
          ...(input.email ? [{ email: input.email }] : []),
        ],
      },
    })
    
    if (!user){
      throw new UnauthorizedException(
        'Invalid username/email or password.',
      );
    }
    
    const isPasswordValid = await bcrypt.compare(
      input.password,
      user.password
    );
    if (!isPasswordValid){
      throw new UnauthorizedException(
        'Invalid username/email or password.'
      );
    }

    const accessToken = this.jwtService.sign({
      sub: user.id,
      username: user.username,
      email: user.email,
    });

    return {
      accessToken, user
    };
  }

  async findAll() {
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

  async updateUser(id: number, input: CreateUserInput) {
    try {
      const hashedPassword = await bcrypt.hash(input.password, 12);
      return await this.prisma.user.update({
        where: { id },
        data: {
          username: input.username,
          displayName: input.displayName,
          email: input.email,
          password: hashedPassword,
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
      if (
        error instanceof PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new ConflictException(
          'User not found.',
        );
      }
      throw error;
    }
  }

  async deleteUser(id: number) {
    try {
      return await this.prisma.user.delete({
        where: { id },
      });
    } catch (error) {
      if (
        error instanceof PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new ConflictException(
          'User not found.',
        );
      }
      throw error;
    }
  }
}
