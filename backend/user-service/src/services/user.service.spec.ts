import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';

jest.mock('@nestjs/jwt', () => ({
  JwtService: class JwtService {
    sign = jest.fn();
  },
}));

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import { UserService } from './user.service';
import { PrismaService } from './prisma.service';

describe('UserService - login', () => {
  let userService: UserService;
  let jwtService: JwtService;

  const prismaMock = {
    user: {
      findFirst: jest.fn(),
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

    (jwtService.sign as jest.Mock).mockReturnValue('mock-jwt-token');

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
