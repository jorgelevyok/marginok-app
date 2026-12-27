import { Test, TestingModule } from '@nestjs/testing';
import {
  HealthCheckService,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import { HealthController } from './health.controller.js';

describe('HealthController', () => {
  let controller: HealthController;
  const healthCheck = vi.fn();
  const pingCheck = vi.fn();

  beforeEach(async () => {
    healthCheck.mockReset();
    pingCheck.mockReset();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: HealthCheckService,
          useValue: { check: healthCheck },
        },
        {
          provide: TypeOrmHealthIndicator,
          useValue: { pingCheck },
        },
      ],
    }).compile();

    controller = module.get(HealthController);
  });

  it('checks the database connection', async () => {
    const pingResult = { database: { status: 'up' } };
    const withTimeout = vi.fn().mockResolvedValue(pingResult);
    pingCheck.mockReturnValue({ withTimeout });
    healthCheck.mockImplementation(async (checks: Array<() => Promise<unknown>>) => {
      const [check] = checks;
      return {
        status: 'ok',
        info: await check?.(),
      };
    });

    await expect(controller.check()).resolves.toEqual({
      status: 'ok',
      info: pingResult,
    });
    expect(pingCheck).toHaveBeenCalledWith('database');
    expect(withTimeout).toHaveBeenCalledWith(1000);
  });
});
