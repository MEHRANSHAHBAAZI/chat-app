import { Test, TestingModule } from '@nestjs/testing';
import { UserController } from './user.controller';
import { UserService } from '../../services/user.service';

jest.mock('../../services/user.service', () => ({
  UserService: class UserService {},
}));

describe('UserController', () => {
  let userController: UserController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [UserController],
      providers: [
        {
          provide: UserService,
          useValue: {
            health: jest.fn().mockReturnValue({ status: 200 }),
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
