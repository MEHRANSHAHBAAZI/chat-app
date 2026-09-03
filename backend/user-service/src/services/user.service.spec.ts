import { Test, TestingModule } from '@nestjs/testing';
import {UnauthorizedException}
from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UserService } from './user.service';
import { PrismaService } from './prisma.service';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/client';

jest.mock('@nestjs/jwt', () => ({
  JwtService: class JwtService {
    sign = jest.fn();
  },
}));

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

describe('UserService', () => {
  let userService: UserService;
  let jwtService: JwtService;

  const prismaMock = {
    user: {
      findFirst: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
        JwtService,
      ],
    }).compile();

    userService = module.get<UserService>(UserService);
    jwtService = module.get<JwtService>(JwtService);
  });

  
  // CREATE USER
  it('should create a user successfully', async () => {
    const input = {
      username: 'newuser',
      displayName: 'New User',
      email: 'newuser@example.com',
      password: 'Test123456!',
    };

    const createdUser = {
      id: 10,
      username: 'newuser',
      displayName: 'New User',
      email: 'newuser@example.com',
      password: 'hashed-password',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-password');

    prismaMock.user.create.mockResolvedValue(createdUser);

    const result = await userService.createUser(input);

    expect(bcrypt.hash).toHaveBeenCalledWith(
      'Test123456!',
      12,
    );

    expect(prismaMock.user.create).toHaveBeenCalledWith({
      data: {
        username: 'newuser',
        displayName: 'New User',
        email: 'newuser@example.com',
        password: 'hashed-password',
      },
    });

    expect(result).toEqual(createdUser);
  });
  it('should throw ConflictException when email already exists', async () => {
    const input = {
      username: 'newuser',
      displayName: 'New User',
      email: 'newuser@example.com',
      password: 'Test123456!',
    };

    (bcrypt.hash as jest.Mock).mockResolvedValue(
      'hashed-password',
    );

    const prismaError = new PrismaClientKnownRequestError(
      'Unique constraint failed on the fields: (`email`)',
      {
        code: 'P2002',
        clientVersion: '7.9.1',
      },
    );

    prismaMock.user.create.mockRejectedValue(prismaError);

    await expect(
      userService.createUser(input),
    ).rejects.toThrow(
      'A user with this email already exists.',
    );
  });

  
  // FIND ALL USERS
  it('should return all users', async () => {
    const users = [
      {
        id: 1,
        username: 'user1',
        displayName: 'User One',
        email: 'user1@example.com',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 2,
        username: 'user2',
        displayName: 'User Two',
        email: 'user2@example.com',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    prismaMock.user.findMany.mockResolvedValue(users);

    const result = await userService.findAll();

    expect(prismaMock.user.findMany).toHaveBeenCalledWith({
      select: {
        id: true,
        username: true,
        displayName: true,
        email: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    expect(result).toEqual(users);
  });


  // UPDATE USER
  it('should update a user successfully', async () => {
    const input = {
      username: 'updateduser',
      displayName: 'Updated User',
      email: 'updated@example.com',
      password: 'NewPassword123!',
    };

    const updatedUser = {
      id: 11,
      username: 'updateduser',
      displayName: 'Updated User',
      email: 'updated@example.com',
      password: 'hashed-new-password',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    (bcrypt.hash as jest.Mock).mockResolvedValue(
      'hashed-new-password',
    );

    prismaMock.user.update.mockResolvedValue(updatedUser);

    const result = await userService.updateUser(11, input);

    expect(bcrypt.hash).toHaveBeenCalledWith(
      'NewPassword123!',
      12,
    );

    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: {
        id: 11,
      },
      data: {
        username: 'updateduser',
        displayName: 'Updated User',
        email: 'updated@example.com',
        password: 'hashed-new-password',
      },
    });

    expect(result).toEqual(updatedUser);
  });

  it('should throw ConflictException when user not found during update', async () => {
    const input = {
      username: 'updateduser',
      displayName: 'Updated User',
      email: 'updated@example.com',
      password: 'NewPassword123!',
    };

    (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-new-password');

    const prismaError = new PrismaClientKnownRequestError(
      'Record to update not found.',
      {
        code: 'P2025',
        clientVersion: '7.9.1',
      },
    );
    prismaMock.user.update.mockRejectedValue(prismaError);

    await expect(
      userService.updateUser(11, input),
    ).rejects.toThrow("User not found.");
  });

  it('should throw ConflictException when email already exists during update', async () => {
    const input = {
      username: 'updateduser',
      displayName: 'Updated User',
      email: 'updated@example.com',
      password: 'NewPassword123!',
    };

    (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-new-password');

    const prismaError = new PrismaClientKnownRequestError(
      'Unique constraint failed on the fields: (`email`)',
      {
        code: 'P2002',
        clientVersion: '7.9.1',
      },
    );
    prismaMock.user.update.mockRejectedValue(prismaError);

    await expect(
      userService.updateUser(11, input),
    ).rejects.toThrow("A user with this email already exists.");
  });

  // LOGIN
  it('should login successfully with valid username and password', async () => {
    const user = {
      id: 9,
      username: 'mehran5889',
      displayName: 'MEHRAN',
      email: 'mehranshahbazi96@gmail.com',
      password: 'hashed-password',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    prismaMock.user.findFirst.mockResolvedValue(user);

    (bcrypt.compare as jest.Mock).mockResolvedValue(true);

    (jwtService.sign as jest.Mock).mockReturnValue(
      'mock-jwt-token',
    );

    const result = await userService.login({
      username: 'mehran5889',
      password: 'correct-password',
    });

    expect(prismaMock.user.findFirst).toHaveBeenCalledWith({
      where: {
        OR: [{ username: 'mehran5889' }],
      },
    });

    expect(bcrypt.compare).toHaveBeenCalledWith(
      'correct-password',
      'hashed-password',
    );

    expect(jwtService.sign).toHaveBeenCalledWith({
      sub: 9,
      username: 'mehran5889',
      email: 'mehranshahbazi96@gmail.com',
    });

    expect(result).toEqual({
      accessToken: 'mock-jwt-token',
      user,
    });
  });

  // DELETE USER
  it('should delete a user successfully', async () => {
    const deletedUser = {
      id: 12,
      username: 'deleteuser',
      displayName: 'Delete User',
      email: 'delete@example.com',
      password: 'hashed-password',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    prismaMock.user.delete.mockResolvedValue(deletedUser);

    const result = await userService.deleteUser(12);

    expect(prismaMock.user.delete).toHaveBeenCalledWith({
      where: {
        id: 12,
      },
    });

    expect(result).toEqual(deletedUser);
  });

  it('should throw UnauthorizedException when user is not found', async () => {
    const prismaError = new PrismaClientKnownRequestError(
      'Record to delete does not exist.',
      {
        code: 'P2025',
        clientVersion: '7.9.1',
      },
    );
    prismaMock.user.delete.mockRejectedValue(prismaError);

    await expect(
      userService.deleteUser(12),
    ).rejects.toThrow("User not found.");
  });

  it('should throw UnauthorizedException with invalid password', async () => {
    const user = {
      id: 9,
      username: 'mehran5889',
      displayName: 'MEHRAN',
      email: 'mehranshahbazi96@gmail.com',
      password: 'hashed-password',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    prismaMock.user.findFirst.mockResolvedValue(user);

    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    await expect(
      userService.login({
        username: 'mehran5889',
        password: 'wrong-password',
      }),
    ).rejects.toThrow(
      new UnauthorizedException(
        'Invalid username/email or password.',
      ),
    );

    expect(jwtService.sign).not.toHaveBeenCalled();
  });
});
