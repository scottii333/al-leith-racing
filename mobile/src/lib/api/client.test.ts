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
    const onNoPass = jest.fn(() => Promise.resolve());
    const signedOut = createApiClient({
      baseUrl: BASE,
      getPass: () => Promise.resolve(undefined),
      fetch: send,
      onNoPass,
    });
    await expect(signedOut('/me')).resolves.toEqual({ ok: false, problem: 'no-pass' });
    expect(onNoPass).toHaveBeenCalledTimes(1);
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
    [400, 'refused'],
    [403, 'refused'],
    [404, 'not-found'],
    [409, 'conflict'],
    [429, 'unavailable'],
    [500, 'unavailable'],
    [503, 'unavailable'],
  ])('turns the answer %i into %s', async (status, problem) => {
    const get = createApiClient({ baseUrl: BASE, getPass: withPass, fetch: answer(status) });
    await expect(get('/me')).resolves.toEqual({ ok: false, problem });
  });

  it('passes on the errorCode of a 400, 409 or 503, so a form can tell the reasons apart', async () => {
    const refused = (status: number, body: unknown) =>
      createApiClient({ baseUrl: BASE, getPass: withPass, fetch: answer(status, body) });
    await expect(refused(409, { errorCode: 'version_conflict' })('/x')).resolves.toEqual({
      ok: false,
      problem: 'conflict',
      code: 'version_conflict',
    });
    await expect(refused(400, { errorCode: 'reference_not_found' })('/x')).resolves.toEqual({
      ok: false,
      problem: 'refused',
      code: 'reference_not_found',
    });
    await expect(refused(503, { errorCode: 'translation_failed' })('/x')).resolves.toEqual({
      ok: false,
      problem: 'unavailable',
      code: 'translation_failed',
    });
  });

  it('ignores a code that is not of the shape our server makes, or on another status', async () => {
    const refused = (status: number, body: unknown) =>
      createApiClient({ baseUrl: BASE, getPass: withPass, fetch: answer(status, body) });
    for (const body of [{ errorCode: 'Version Conflict!' }, { errorCode: 7 }, 'text']) {
      await expect(refused(409, body)('/x')).resolves.toEqual({ ok: false, problem: 'conflict' });
    }
    await expect(refused(500, { errorCode: 'version_conflict' })('/x')).resolves.toEqual({
      ok: false,
      problem: 'unavailable',
    });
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

  it('posts JSON with the pass, and reads only by default', async () => {
    const send = answer(201, { id: 'new' });
    const call = createApiClient({ baseUrl: BASE, getPass: withPass, fetch: send });
    await expect(call('/members', { post: { role: 'owner' } })).resolves.toEqual({
      ok: true,
      data: { id: 'new' },
    });
    expect(send).toHaveBeenCalledWith(
      `${BASE}/members`,
      expect.objectContaining({
        method: 'POST',
        body: '{"role":"owner"}',
        headers: expect.objectContaining({
          Authorization: 'Bearer the-pass',
          'Content-Type': 'application/json',
        }) as unknown,
      }),
    );
    await call('/me');
    expect(send).toHaveBeenLastCalledWith(`${BASE}/me`, expect.objectContaining({ method: 'GET' }));
  });

  it('sends a change as PATCH with its JSON and the pass', async () => {
    const send = answer(200, { id: 'p1' });
    const call = createApiClient({ baseUrl: BASE, getPass: withPass, fetch: send });
    await expect(call('/members/p1/name', { patch: { fullName: 'Karl Burke' } })).resolves.toEqual({
      ok: true,
      data: { id: 'p1' },
    });
    expect(send).toHaveBeenCalledWith(
      `${BASE}/members/p1/name`,
      expect.objectContaining({
        method: 'PATCH',
        body: '{"fullName":"Karl Burke"}',
        headers: expect.objectContaining({
          Authorization: 'Bearer the-pass',
          'Content-Type': 'application/json',
        }) as unknown,
      }),
    );
  });

  it('sends a removal as DELETE with the pass and no body', async () => {
    const send = jest.fn(() => Promise.resolve(new Response(null, { status: 204 })));
    const call = createApiClient({ baseUrl: BASE, getPass: withPass, fetch: send });
    await expect(call('/race-entries/r1', { remove: true })).resolves.toEqual({
      ok: true,
      data: null,
    });
    expect(send).toHaveBeenCalledWith(
      `${BASE}/race-entries/r1`,
      expect.objectContaining({
        method: 'DELETE',
        headers: expect.objectContaining({ Authorization: 'Bearer the-pass' }) as unknown,
      }),
    );
    expect(send.mock.calls[0]).not.toHaveProperty([1, 'body']);
  });

  it('sets a mark as PUT with the pass and no body', async () => {
    const send = jest.fn(() => Promise.resolve(new Response(null, { status: 204 })));
    const call = createApiClient({ baseUrl: BASE, getPass: withPass, fetch: send });
    await expect(call('/updates/u1/like', { put: true })).resolves.toEqual({
      ok: true,
      data: null,
    });
    expect(send).toHaveBeenCalledWith(
      `${BASE}/updates/u1/like`,
      expect.objectContaining({
        method: 'PUT',
        headers: expect.objectContaining({ Authorization: 'Bearer the-pass' }) as unknown,
      }),
    );
    expect(send.mock.calls[0]).not.toHaveProperty([1, 'body']);
  });

  it('sets a record with a body as PUT with JSON', async () => {
    const send = answer(200, { id: 'h1' });
    const call = createApiClient({ baseUrl: BASE, getPass: withPass, fetch: send });
    await expect(call('/horses/h1/photo', { put: { key: 'k1' } })).resolves.toEqual({
      ok: true,
      data: { id: 'h1' },
    });
    expect(send).toHaveBeenCalledWith(
      `${BASE}/horses/h1/photo`,
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ key: 'k1' }),
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }) as unknown,
      }),
    );
  });

  it('takes an answer with no body as a yes', async () => {
    const empty = () => Promise.resolve(new Response(null, { status: 204 }));
    const call = createApiClient({ baseUrl: BASE, getPass: withPass, fetch: empty });
    await expect(call('/members/1')).resolves.toEqual({ ok: true, data: null });
  });
});
