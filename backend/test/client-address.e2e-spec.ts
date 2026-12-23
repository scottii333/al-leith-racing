import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';

const phone = {
  platform: 'ios',
  pushToken: 'cd'.repeat(32),
  language: 'en',
};

// The setting is read when the app module loads, so each test loads a fresh copy with its own value.
async function startWith(proxies: string) {
  vi.resetModules();
  vi.stubEnv('TRUSTED_PROXIES', proxies);
  const { createTestApp } = await import('./support/test-app.js');
  return (await createTestApp()).app;
}

const register = (app: INestApplication<App>, forwardedFor: string) =>
  request(app.getHttpServer())
    .post('/devices')
    .set('X-Forwarded-For', forwardedFor)
    .send(phone);

describe('Visitor address behind a proxy (e2e)', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('ignores a forwarded address by default, so it cannot be faked to dodge the limit', async () => {
    const app = await startWith('0');
    try {
      for (let i = 0; i < 20; i++)
        await register(app, `9.9.9.${i}`).expect(204);
      await register(app, '8.8.8.8').expect(429);
    } finally {
      await app.close();
    }
  });

  it('tells visitors apart by the address the proxy forwards, once the proxy is trusted', async () => {
    const app = await startWith('1');
    try {
      for (let i = 0; i < 20; i++) await register(app, '7.7.7.7').expect(204);
      await register(app, '7.7.7.7').expect(429);
      await register(app, '6.6.6.6').expect(204);
    } finally {
      await app.close();
    }
  });

  it('tells visitors apart by the Forwarded header API Gateway sends, not by what a caller adds to it', async () => {
    const app = await startWith('1');
    const from = (forwarded: string) =>
      request(app.getHttpServer())
        .post('/devices')
        .set('Forwarded', forwarded)
        .send(phone);
    try {
      for (let i = 0; i < 20; i++)
        await from(`for=9.9.9.${i}, for=7.7.7.7;proto=https`).expect(204);
      await from('for=7.7.7.7').expect(429);
      await from('for=6.6.6.6').expect(204);
    } finally {
      await app.close();
    }
  });
});
