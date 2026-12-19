import { createPublicClient } from '@/lib/api/client';

const BASE = 'https://api.example.com';
const answer = (status: number, body: unknown = {}) =>
  jest.fn(() => Promise.resolve(new Response(JSON.stringify(body), { status })));

describe('createPublicClient', () => {
  const sentHeaders = (send: jest.Mock) =>
    (send.mock.calls[0] as [string, { headers: Record<string, string> }])[1].headers;

  it('reads an answer with no pass and no Authorization header', async () => {
    const send = answer(200, { asOf: 'x' });
    const callPublic = createPublicClient({ baseUrl: BASE, fetch: send });
    await expect(callPublic('/content')).resolves.toEqual({
      ok: true,
      data: { asOf: 'x' },
      etag: undefined,
    });
    expect(send).toHaveBeenCalledWith(
      `${BASE}/content`,
      expect.objectContaining({ method: 'GET' }),
    );
    expect(sentHeaders(send)).not.toHaveProperty('Authorization');
  });

  it('gives back the tag of the answer and sends the held tag with If-None-Match', async () => {
    const send = jest.fn(() =>
      Promise.resolve(new Response('{}', { status: 200, headers: { ETag: '"abc"' } })),
    );
    const callPublic = createPublicClient({ baseUrl: BASE, fetch: send });
    await expect(callPublic('/content', { ifNoneMatch: '"old"' })).resolves.toMatchObject({
      etag: '"abc"',
    });
    expect(sentHeaders(send)).toMatchObject({ 'If-None-Match': '"old"' });
  });

  it('sends no If-None-Match when it holds no tag', async () => {
    const send = answer(200);
    await createPublicClient({ baseUrl: BASE, fetch: send })('/content');
    expect(sentHeaders(send)).not.toHaveProperty('If-None-Match');
  });

  it('takes 304 as "unchanged", not as a failure', async () => {
    const send = jest.fn(() => Promise.resolve(new Response(null, { status: 304 })));
    const callPublic = createPublicClient({ baseUrl: BASE, fetch: send });
    await expect(callPublic('/content', { ifNoneMatch: '"abc"' })).resolves.toEqual({
      ok: true,
      notModified: true,
    });
  });

  it.each([
    [429, 'unavailable'],
    [500, 'unavailable'],
    [404, 'not-found'],
  ])('turns the answer %i into %s', async (status, problem) => {
    const callPublic = createPublicClient({ baseUrl: BASE, fetch: answer(status) });
    await expect(callPublic('/content')).resolves.toEqual({ ok: false, problem });
  });

  it('says network with no internet or an answer that is not JSON', async () => {
    const offline = jest.fn(() => Promise.reject(new Error('offline')));
    await expect(
      createPublicClient({ baseUrl: BASE, fetch: offline })('/content'),
    ).resolves.toEqual({
      ok: false,
      problem: 'network',
    });
    const html = jest.fn(() => Promise.resolve(new Response('<html>', { status: 200 })));
    await expect(createPublicClient({ baseUrl: BASE, fetch: html })('/content')).resolves.toEqual({
      ok: false,
      problem: 'network',
    });
  });

  it('calls nothing for a build with no API address or a path that could leave our API', async () => {
    const send = answer(200);
    const none = createPublicClient({ baseUrl: undefined, fetch: send });
    await expect(none('/content')).resolves.toEqual({ ok: false, problem: 'unavailable' });
    const callPublic = createPublicClient({ baseUrl: BASE, fetch: send });
    for (const path of [
      '.evil.com/content',
      '@evil.com/content',
      '//evil.com/content',
      'content',
    ]) {
      await expect(callPublic(path)).resolves.toEqual({ ok: false, problem: 'unavailable' });
    }
    expect(send).not.toHaveBeenCalled();
  });
});
