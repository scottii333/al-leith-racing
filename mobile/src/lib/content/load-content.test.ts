import { ApiFailure, type PublicAnswer, type PublicRequest } from '@/lib/api/client';
import { createContentLoader } from '@/lib/content/load-content';
import { SNAPSHOT } from '@/lib/content/snapshot';

const MINUTE = 60_000;
const good = (etag = '"v1"'): PublicAnswer => ({ ok: true, data: SNAPSHOT, etag });
const unchanged: PublicAnswer = { ok: true, notModified: true };
const asks = (...answers: PublicAnswer[]) => {
  const call = jest.fn((_path: string, _request?: PublicRequest) =>
    Promise.resolve(answers.shift() ?? ({ ok: false, problem: 'network' } as PublicAnswer)),
  );
  return call;
};
const sentTag = (call: jest.Mock, nth: number) =>
  (call.mock.calls[nth] as [string, PublicRequest])[1].ifNoneMatch;

describe('createContentLoader', () => {
  it('asks for /content with no tag the first time and keeps the answer', async () => {
    const call = asks(good());
    const loader = createContentLoader(call, () => 0);
    expect(loader.lastGood()).toBeUndefined();
    await expect(loader.load()).resolves.toEqual(SNAPSHOT);
    expect(call.mock.calls[0]?.[0]).toBe('/content');
    expect(sentTag(call, 0)).toBeUndefined();
    expect(loader.lastGood()).toEqual(SNAPSHOT);
  });

  it('sends the tag of a young copy and keeps the copy when our server says unchanged', async () => {
    const call = asks(good(), unchanged);
    let now = 0;
    const loader = createContentLoader(call, () => now);
    await loader.load();
    now = 10 * MINUTE;
    await expect(loader.load()).resolves.toEqual(SNAPSHOT);
    expect(sentTag(call, 1)).toBe('"v1"');
  });

  it('asks in full once the copy is 45 minutes old, because its photo links may end soon', async () => {
    const call = asks(good(), good('"v2"'), good('"v3"'));
    let now = 0;
    const loader = createContentLoader(call, () => now);
    await loader.load();
    now = 44 * MINUTE;
    await loader.load();
    expect(sentTag(call, 1)).toBe('"v1"');
    // The second answer was full, so its links are new and its tag may go again.
    now = 44 * MINUTE + 46 * MINUTE;
    await loader.load();
    expect(sentTag(call, 2)).toBeUndefined();
  });

  it('does not make an old copy young again when our server says unchanged', async () => {
    const call = asks(good(), unchanged, unchanged);
    let now = 0;
    const loader = createContentLoader(call, () => now);
    await loader.load();
    now = 40 * MINUTE;
    await loader.load();
    now = 50 * MINUTE;
    await loader.load().catch(() => undefined);
    expect(sentTag(call, 2)).toBeUndefined();
  });

  it('fails when our server says unchanged to a call that held nothing', async () => {
    const loader = createContentLoader(asks(unchanged), () => 0);
    await expect(loader.load()).rejects.toMatchObject({ problem: 'unavailable' });
  });

  it('fails with the problem and keeps the last good answer when the call fails', async () => {
    const loader = createContentLoader(
      asks(good(), { ok: false, problem: 'network' }, { ok: false, problem: 'unavailable' }),
      () => 0,
    );
    await loader.load();
    await expect(loader.load()).rejects.toBeInstanceOf(ApiFailure);
    await expect(loader.load()).rejects.toMatchObject({ problem: 'unavailable' });
    expect(loader.lastGood()).toEqual(SNAPSHOT);
  });

  it('refuses an answer of the wrong shape and keeps the last good answer', async () => {
    const loader = createContentLoader(
      asks(good(), { ok: true, data: { trainers: 'x' }, etag: '"v9"' }),
      () => 0,
    );
    await loader.load();
    await expect(loader.load()).rejects.toMatchObject({ problem: 'unavailable' });
    expect(loader.lastGood()).toEqual(SNAPSHOT);
  });
});
