import { Test, TestingModule } from '@nestjs/testing';
import { UserController } from './user.controller';
import { UserService } from '../../services/user.service';
import { PrismaService } from '../../services/prisma.service';

describe('UserController', () => {
  let userController: UserController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [UserController],
      providers: [
        UserService,
        {
          provide: PrismaService,
          useValue: {
            user: {
              findMany: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    userController = app.get<UserController>(UserController);
  });

  it('should return the health status', () => {
    const actualStatus = userController.health();
    const expectedStatus = { status: 200 };
    expect(actualStatus).toEqual(expectedStatus);
  });
});
