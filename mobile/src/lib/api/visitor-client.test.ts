import { createVisitorClient } from './visitor-client';

function fakeFetch(status: number) {
  const calls: { url: string; init: RequestInit }[] = [];
  const send = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(null, { status });
  }) as unknown as typeof fetch;
  return { send, calls };
}

describe('createVisitorClient', () => {
  it('posts the message as JSON with no Authorization header', async () => {
    const { send, calls } = fakeFetch(204);
    const call = createVisitorClient({ baseUrl: 'https://api.example.com', fetch: send });

    expect(await call('/devices', { platform: 'ios' })).toEqual({ ok: true });
    expect(calls[0]!.url).toBe('https://api.example.com/devices');
    expect(calls[0]!.init.method).toBe('POST');
    expect(calls[0]!.init.body).toBe('{"platform":"ios"}');
    expect(JSON.stringify(calls[0]!.init.headers).toLowerCase()).not.toContain('authorization');
  });

  it('says what went wrong without a body', async () => {
    const bad = createVisitorClient({ baseUrl: 'https://a.example', fetch: fakeFetch(400).send });
    const busy = createVisitorClient({ baseUrl: 'https://a.example', fetch: fakeFetch(429).send });

    expect(await bad('/devices', {})).toEqual({ ok: false, problem: 'refused' });
    expect(await busy('/devices', {})).toEqual({ ok: false, problem: 'unavailable' });
  });

  it('gives "network" when the phone cannot reach the server', async () => {
    const send = (async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch;
    const call = createVisitorClient({ baseUrl: 'https://a.example', fetch: send });

    expect(await call('/devices', {})).toEqual({ ok: false, problem: 'network' });
  });

  it('stays on our API: no address and no path that could join another host', async () => {
    const { send, calls } = fakeFetch(204);
    const none = createVisitorClient({ baseUrl: undefined, fetch: send });
    const call = createVisitorClient({ baseUrl: 'https://a.example', fetch: send });

    expect(await none('/devices', {})).toEqual({ ok: false, problem: 'unavailable' });
    expect(await call('//evil.example/x', {})).toEqual({ ok: false, problem: 'unavailable' });
    expect(await call('evil.example', {})).toEqual({ ok: false, problem: 'unavailable' });
    expect(calls).toHaveLength(0);
  });
});
