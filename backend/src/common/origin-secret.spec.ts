import { ORIGIN_SECRET_HEADER, requireOriginSecret } from './origin-secret.js';

const SECRET = 'a'.repeat(40);

function call(
  headers: Record<string, string>,
  path = '/horses',
  from = '10.0.5.9',
) {
  const middleware = requireOriginSecret(SECRET);
  let status: number | undefined;
  let body: unknown;
  let nextCalled = false;
  middleware(
    {
      path,
      socket: { remoteAddress: from },
      header: (name: string) => headers[name.toLowerCase()],
    },
    {
      status(code: number) {
        status = code;
        return {
          json(sent: unknown) {
            body = sent;
          },
        };
      },
    },
    () => {
      nextCalled = true;
    },
  );
  return { status, body, nextCalled };
}

describe('requireOriginSecret', () => {
  it('lets a call through when it carries the right secret', () => {
    expect(call({ [ORIGIN_SECRET_HEADER]: SECRET }).nextCalled).toBe(true);
  });

  it('refuses a call with no secret, a wrong one, or one of another length, with the same bare 403', () => {
    const wrong: Record<string, string>[] = [
      {},
      { [ORIGIN_SECRET_HEADER]: 'b'.repeat(40) },
      { [ORIGIN_SECRET_HEADER]: SECRET.slice(0, 10) },
      { [ORIGIN_SECRET_HEADER]: `${SECRET}x` },
      { [ORIGIN_SECRET_HEADER]: '' },
    ];
    for (const headers of wrong) {
      const result = call(headers);
      expect(result.nextCalled).toBe(false);
      expect(result.status).toBe(403);
      expect(result.body).toEqual({ statusCode: 403, message: 'Forbidden' });
    }
  });

  it('lets the container check its own /health from inside, and nothing else without the secret', () => {
    expect(call({}, '/health', '127.0.0.1').nextCalled).toBe(true);
    expect(call({}, '/health', '::ffff:127.0.0.1').nextCalled).toBe(true);
    expect(call({}, '/ready', '127.0.0.1').nextCalled).toBe(false);
    expect(call({}, '/health', '10.0.5.9').nextCalled).toBe(false);
  });
});
