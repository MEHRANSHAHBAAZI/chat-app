
import { Test, TestingModule } from '@nestjs/testing';
import { RedisService } from './redis.service';

describe('RedisService', () => {
  let moduleRef: TestingModule;
  let redisService: RedisService;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      providers: [RedisService],
    }).compile();

    redisService = moduleRef.get(RedisService);
    await redisService.onModuleInit();
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  it('should connect to Redis and respond to PING', async () => {
    const response = await redisService.getClient().ping();
    expect(response).toBe('PONG');
  });
});
