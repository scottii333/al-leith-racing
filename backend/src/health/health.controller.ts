import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { HealthCheck, HealthCheckService } from '@nestjs/terminus';
import { SkipThrottle } from '@nestjs/throttler';
import { DatabaseHealthIndicator } from './database.health.js';

// AWS asks these two addresses every few seconds whether to keep the server and send it requests.
// They are open without sign-in, never rate limited, and say only up or down.
@SkipThrottle()
@Controller()
@Public()
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly database: DatabaseHealthIndicator,
  ) {}

  // Never touches the database, so a database problem does not get a healthy server restarted.
  @Get('health')
  @HealthCheck()
  live() {
    return this.health.check([]);
  }

  // Anyone may ask, so it says only up or down; what failed is written in the log.
  @Get('ready')
  async ready() {
    try {
      await this.health.check([() => this.database.isHealthy('database')]);
      return { status: 'up' };
    } catch (error) {
      if (!(error instanceof ServiceUnavailableException)) throw error;
      throw new ServiceUnavailableException({ status: 'down' });
    }
  }
}
