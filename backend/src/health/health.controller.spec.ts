import { ServiceUnavailableException } from '@nestjs/common';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test } from '@nestjs/testing';
import { TerminusModule } from '@nestjs/terminus';
import { DatabaseHealthIndicator } from './database.health.js';
import { HealthController } from './health.controller.js';

async function makeController(execute: () => Promise<unknown>) {
  const moduleRef = await Test.createTestingModule({
    imports: [TerminusModule.forRoot({ logger: false })],
    controllers: [HealthController],
    providers: [
      DatabaseHealthIndicator,
      { provide: getDrizzleToken(), useValue: { execute } },
    ],
  }).compile();
  return moduleRef.get(HealthController);
}

describe('HealthController', () => {
  it('says the server is alive without asking the database', async () => {
    const execute = vi.fn();
    const controller = await makeController(execute);

    await expect(controller.live()).resolves.toMatchObject({ status: 'ok' });
    expect(execute).not.toHaveBeenCalled();
  });

  it('is ready when the database answers', async () => {
    const controller = await makeController(() =>
      Promise.resolve({ rows: [] }),
    );

    const result = await controller.ready();
    expect(result.status).toBe('ok');
    // Only the state and the time taken, never the query result.
    expect(result.info?.database).toEqual({
      status: 'up',
      responseTime: expect.any(Number),
    });
  });

  it('is not ready (503) when the database does not answer', async () => {
    const controller = await makeController(() =>
      Promise.reject(new Error('connection refused')),
    );

    const error = await controller.ready().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ServiceUnavailableException);
    // The database's own error text (host, user name) never reaches the caller.
    const body = JSON.stringify(
      (error as ServiceUnavailableException).getResponse(),
    );
    expect(body).toContain('unavailable');
    expect(body).not.toContain('connection refused');
  });
});
