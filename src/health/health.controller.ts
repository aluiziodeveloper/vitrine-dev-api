import { Public } from '@nestjs/authentication';
import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import {
  HealthCheck,
  type HealthCheckResult,
  HealthCheckService,
  type HealthIndicatorFunction,
  PrismaHealthIndicator,
} from '@nestjs/terminus';
import { ApiError } from '../common/api-docs.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { healthSchema } from './health.schemas.js';

@Controller('health')
@Public()
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly prismaHealth: PrismaHealthIndicator,
    private readonly prisma: PrismaService,
  ) {}

  /** Liveness: the process answers. It checks no dependency, so a database outage never restarts the API. */
  @Get()
  @HealthCheck({ swaggerDocumentation: false })
  @ApiOkResponse({ standardSchema: healthSchema })
  live(): Promise<HealthCheckResult> {
    return this.check([]);
  }

  /** Readiness: the API can serve requests, because the database answers. */
  @Get('ready')
  @HealthCheck({ swaggerDocumentation: false })
  @ApiOkResponse({ standardSchema: healthSchema })
  @ApiError(503, 'Uma dependência não respondeu, como o banco')
  ready(): Promise<HealthCheckResult> {
    return this.check([
      () => this.prismaHealth.pingCheck('database', this.prisma),
    ]);
  }

  /**
   * The route is public: a failure names what is down, and the error itself
   * (with the address of the database) stays in the log of Terminus.
   */
  private async check(
    indicators: HealthIndicatorFunction[],
  ): Promise<HealthCheckResult> {
    try {
      return await this.health.check(indicators);
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        const result = error.getResponse() as HealthCheckResult;
        const down = Object.keys(result.error ?? {}).join(', ');
        throw new ServiceUnavailableException(`Not ready: ${down}`);
      }
      throw error;
    }
  }
}
