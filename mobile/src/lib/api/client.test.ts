import { createApiClient } from '@/lib/api/client';

const BASE = 'https://api.example.com';
const withPass = () => Promise.resolve('the-pass');
const answer = (status: number, body: unknown = {}) =>
  jest.fn(() => Promise.resolve(new Response(JSON.stringify(body), { status })));

describe('createApiClient', () => {
  it('sends the Cognito pass and gives back the answer', async () => {
    const send = answer(200, { id: 'p1' });
    const get = createApiClient({ baseUrl: BASE, getPass: withPass, fetch: send });
    await expect(get('/me')).resolves.toEqual({ ok: true, data: { id: 'p1' } });
    expect(send).toHaveBeenCalledWith(
      `${BASE}/me`,
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer the-pass' }) as unknown,
      }),
    );
  });

  it('calls nothing when nobody is signed in or the build has no API address', async () => {
    const send = answer(200);
    const signedOut = createApiClient({
      baseUrl: BASE,
      getPass: () => Promise.resolve(undefined),
      fetch: send,
    });
    await expect(signedOut('/me')).resolves.toEqual({ ok: false, problem: 'signed-out' });
    const noAddress = createApiClient({ baseUrl: undefined, getPass: withPass, fetch: send });
    await expect(noAddress('/me')).resolves.toEqual({ ok: false, problem: 'unavailable' });
    expect(send).not.toHaveBeenCalled();
  });

  it('never sends the pass for a path that could lead to another host', async () => {
    const send = answer(200);
    const get = createApiClient({ baseUrl: BASE, getPass: withPass, fetch: send });
    for (const path of ['.evil.com/me', '@evil.com/me', '//evil.com/me', 'me']) {
      await expect(get(path)).resolves.toEqual({ ok: false, problem: 'unavailable' });
    }
    expect(send).not.toHaveBeenCalled();
  });

  it.each([
    [401, 'signed-out'],
    [403, 'refused'],
    [404, 'refused'],
    [500, 'unavailable'],
    [503, 'unavailable'],
  ])('turns the answer %i into %s', async (status, problem) => {
    const get = createApiClient({ baseUrl: BASE, getPass: withPass, fetch: answer(status) });
    await expect(get('/me')).resolves.toEqual({ ok: false, problem });
  });

  it('says network when there is no internet or the answer is not JSON', async () => {
    const offline = createApiClient({
      baseUrl: BASE,
      getPass: withPass,
      fetch: () => Promise.reject(new TypeError('Network request failed')),
    });
    await expect(offline('/me')).resolves.toEqual({ ok: false, problem: 'network' });
    const notJson = createApiClient({
      baseUrl: BASE,
      getPass: withPass,
      fetch: () => Promise.resolve(new Response('<html>', { status: 200 })),
    });
    await expect(notJson('/me')).resolves.toEqual({ ok: false, problem: 'network' });
  });

  it('gives up on a call that takes too long', async () => {
    const stuck = (_: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_, reject) =>
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted'))),
      );
    const get = createApiClient({ baseUrl: BASE, getPass: withPass, fetch: stuck, timeoutMs: 10 });
    await expect(get('/me')).resolves.toEqual({ ok: false, problem: 'network' });
  });
});
