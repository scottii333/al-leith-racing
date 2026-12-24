import request from 'supertest';

const SECRET = 'e2e-origin-secret-'.padEnd(40, 'x');

// The setting is read when the app module loads, so each test loads a fresh copy with its own value.
async function startWith(secret?: string) {
  vi.resetModules();
  vi.stubEnv('ORIGIN_SECRET', secret);
  const { createTestApp } = await import('./support/test-app.js');
  return (await createTestApp()).app;
}

describe('Only the gateway may reach the server (e2e)', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('refuses every address without the secret, even the public ones, with a bare 403', async () => {
    const app = await startWith(SECRET);
    try {
      for (const path of ['/content', '/team', '/ready', '/horses']) {
        const answer = await request(app.getHttpServer()).get(path);
        expect(answer.status).toBe(403);
        expect(answer.body).toEqual({ statusCode: 403, message: 'Forbidden' });
        expect(answer.headers['cache-control']).toBe('no-store');
      }
      await request(app.getHttpServer())
        .get('/content')
        .set('x-origin-secret', 'not-the-secret'.padEnd(40, 'y'))
        .expect(403);
    } finally {
      await app.close();
    }
  });

  it('answers normally when the gateway adds the secret', async () => {
    const app = await startWith(SECRET);
    try {
      await request(app.getHttpServer())
        .get('/ready')
        .set('x-origin-secret', SECRET)
        .expect(200);
      await request(app.getHttpServer())
        .get('/horses')
        .set('x-origin-secret', SECRET)
        .expect(401);
    } finally {
      await app.close();
    }
  });

  it('checks nothing when no secret is set, as on this computer', async () => {
    const app = await startWith();
    try {
      await request(app.getHttpServer()).get('/ready').expect(200);
    } finally {
      await app.close();
    }
  });
});
