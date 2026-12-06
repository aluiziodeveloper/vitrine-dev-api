import { ServiceUnavailableException } from '@nestjs/common';
import type {
  HealthCheckResult,
  HealthCheckService,
  PrismaHealthIndicator,
} from '@nestjs/terminus';
import type { PrismaService } from '../prisma/prisma.service.js';
import { HealthController } from './health.controller.js';

// What Terminus answered with the database stopped (capturas/12-02).
const databaseDown: HealthCheckResult = {
  status: 'error',
  info: {},
  error: {
    database: {
      status: 'down',
      message: "Can't reach database server at 127.0.0.1:5432",
    },
  },
  details: {
    database: {
      status: 'down',
      message: "Can't reach database server at 127.0.0.1:5432",
    },
  },
};

describe('HealthController', () => {
  it('names what is down, without the error of the database', async () => {
    const health = {
      check: vi
        .fn()
        .mockRejectedValue(new ServiceUnavailableException(databaseDown)),
    } as unknown as HealthCheckService;
    const controller = new HealthController(
      health,
      {} as PrismaHealthIndicator,
      {} as PrismaService,
    );

    const error: unknown = await controller.ready().catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ServiceUnavailableException);
    expect((error as ServiceUnavailableException).getResponse()).toMatchObject({
      message: 'Not ready: database',
    });
    expect(
      JSON.stringify((error as ServiceUnavailableException).getResponse()),
    ).not.toContain('5432');
  });
});
