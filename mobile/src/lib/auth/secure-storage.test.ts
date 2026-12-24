import {
  CHUNK_SIZE,
  createChunkedSecureStore,
  splitIntoChunks,
  type SecureStoreApi,
} from '@/lib/auth/secure-storage';

const THIS_PHONE_ONLY = 5;

/**
 * A pretend secure store that remembers values in memory and refuses big ones like old iPhones.
 * After `stopAfter` steps every step fails, as when the app is closed midway.
 */
function fakeSecureStore(values = new Map<string, string>(), stopAfter = Infinity) {
  let steps = 0;
  const keptAs = new Map<string, number>();
  const step = () => {
    steps += 1;
    if (steps > stopAfter) throw new Error('the app was closed');
  };
  const api: SecureStoreApi = {
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: THIS_PHONE_ONLY,
    getItemAsync: async (key) => {
      step();
      return values.get(key) ?? null;
    },
    setItemAsync: async (key, value, { keychainAccessible }) => {
      step();
      if (value.length > 2048) throw new Error('too large');
      if (!/^[A-Za-z0-9._-]+$/.test(key)) throw new Error('bad key');
      values.set(key, value);
      keptAs.set(key, keychainAccessible);
    },
    deleteItemAsync: async (key) => {
      step();
      values.delete(key);
    },
  };
  return { api, values, keptAs, wasStopped: () => steps > stopAfter };
}

describe('splitIntoChunks', () => {
  it('cuts a long value into pieces no bigger than the limit', () => {
    const chunks = splitIntoChunks('a'.repeat(CHUNK_SIZE * 2 + 5));
    expect(chunks).toHaveLength(3);
    expect(chunks.every((chunk) => chunk.length <= CHUNK_SIZE)).toBe(true);
  });

  it('keeps an empty value as one empty piece', () => {
    expect(splitIntoChunks('')).toEqual(['']);
  });
});

describe('createChunkedSecureStore', () => {
  it('saves and reads back a pass bigger than the secure store allows in one value', async () => {
    const { api } = fakeSecureStore();
    const store = createChunkedSecureStore(api);
    const pass = JSON.stringify({ token: 'x'.repeat(5000) });
    await store.setItem('sb-127-auth-token', pass);
    expect(await store.getItem('sb-127-auth-token')).toBe(pass);
  });

  it('keeps every part of the pass on this phone only, so no backup carries it to another', async () => {
    const { api, keptAs } = fakeSecureStore();
    const store = createChunkedSecureStore(api);
    await store.setItem('key', 'x'.repeat(CHUNK_SIZE * 2));
    await store.setItem('key', 'short');
    expect([...keptAs.keys()].sort()).toEqual(['key.0', 'key.1', 'key.b0', 'key.count']);
    expect(new Set(keptAs.values())).toEqual(new Set([THIS_PHONE_ONLY]));
  });

  it('makes key names safe for the secure store', async () => {
    const { api } = fakeSecureStore();
    const store = createChunkedSecureStore(api);
    await store.setItem('sb:127.0.0.1/auth token', 'pass');
    expect(await store.getItem('sb:127.0.0.1/auth token')).toBe('pass');
  });

  it('leaves no old pieces behind when a shorter pass replaces a longer one', async () => {
    const { api, values } = fakeSecureStore();
    const store = createChunkedSecureStore(api);
    await store.setItem('key', 'x'.repeat(CHUNK_SIZE * 3));
    await store.setItem('key', 'short');
    expect(await store.getItem('key')).toBe('short');
    expect([...values.keys()].sort()).toEqual(['key.b0', 'key.count']);
  });

  it('forgets everything on remove', async () => {
    const { api, values } = fakeSecureStore();
    const store = createChunkedSecureStore(api);
    await store.setItem('key', 'x'.repeat(CHUNK_SIZE * 2));
    await store.removeItem('key');
    expect(await store.getItem('key')).toBeNull();
    expect(values.size).toBe(0);
  });

  it('treats a pass with a missing piece as signed out', async () => {
    const { api, values } = fakeSecureStore();
    const store = createChunkedSecureStore(api);
    await store.setItem('key', 'x'.repeat(CHUNK_SIZE * 2));
    values.delete('key.1');
    expect(await store.getItem('key')).toBeNull();
  });

  it('gives nothing for a key that was never saved', async () => {
    const store = createChunkedSecureStore(fakeSecureStore().api);
    expect(await store.getItem('nothing')).toBeNull();
  });
});

describe('a pass that is replaced or removed', () => {
  const old = 'o'.repeat(CHUNK_SIZE * 2 + 1);
  const next = 'n'.repeat(CHUNK_SIZE + 1);
  /** The phone as an earlier version of the app left it. */
  const fromOlderVersion = () =>
    new Map([
      ['key.0', old.slice(0, CHUNK_SIZE)],
      ['key.1', old.slice(CHUNK_SIZE, CHUNK_SIZE * 2)],
      ['key.2', old.slice(CHUNK_SIZE * 2)],
      ['key.count', '3'],
    ]);
  /** The phone after the pass was renewed once, so its pieces are in the second place. */
  const afterOneRenewal = () =>
    new Map([
      ['key.b0', old.slice(0, CHUNK_SIZE)],
      ['key.b1', old.slice(CHUNK_SIZE, CHUNK_SIZE * 2)],
      ['key.b2', old.slice(CHUNK_SIZE * 2)],
      ['key.count', 'b3'],
    ]);
  const read = (values: Map<string, string>) =>
    createChunkedSecureStore(fakeSecureStore(values).api).getItem('key');

  /** Runs the work again and again, closing the app one step later each time, until it finishes. */
  async function closeAtEveryStep(
    start: () => Map<string, string>,
    work: (store: ReturnType<typeof createChunkedSecureStore>) => Promise<void>,
    check: (values: Map<string, string>) => Promise<void>,
  ) {
    let tries = 0;
    for (let stopped = true; stopped; tries += 1) {
      const phone = fakeSecureStore(start(), tries);
      await work(createChunkedSecureStore(phone.api)).catch(() => undefined);
      stopped = phone.wasStopped();
      await check(phone.values);
    }
    return tries;
  }

  it('is read as before when an earlier version of the app saved it', async () => {
    expect(await read(fromOlderVersion())).toBe(old);
  });

  it.each([
    ['an earlier version', fromOlderVersion],
    ['this version', afterOneRenewal],
  ])('is whole at every step of replacing a pass from %s', async (_, start) => {
    const seen = new Set<string | null>();
    const tries = await closeAtEveryStep(
      start,
      (store) => store.setItem('key', next),
      async (values) => {
        const kept = await read(values);
        seen.add(kept);
        expect([old, next]).toContain(kept);
        // The next renewal works from here, and the one after it leaves nothing behind.
        const store = createChunkedSecureStore(fakeSecureStore(values).api);
        await store.setItem('key', 'short');
        await store.setItem('key', 'last');
        expect(await store.getItem('key')).toBe('last');
        expect(values.size).toBe(2);
      },
    );
    expect(seen).toEqual(new Set([old, next]));
    expect(tries).toBeGreaterThan(6);
  });

  it('is whole or gone at every step of signing out, and never comes back', async () => {
    await closeAtEveryStep(
      afterOneRenewal,
      (store) => store.removeItem('key'),
      async (values) => {
        const kept = await read(values);
        expect([old, null]).toContain(kept);
        if (values.has('key.count')) return;
        expect(kept).toBeNull();
        await createChunkedSecureStore(fakeSecureStore(values).api).removeItem('key');
        expect(values.size).toBe(0);
      },
    );
  });

  it('is never missing for a read in the middle of a renewal', async () => {
    const store = createChunkedSecureStore(fakeSecureStore(fromOlderVersion()).api);
    const renewal = store.setItem('key', next);
    const readMeanwhile = store.getItem('key');
    await renewal;
    expect(await readMeanwhile).toBe(next);
  });

  it('stays when the phone refuses to save the new one, and the next renewal works', async () => {
    const { api } = fakeSecureStore(fromOlderVersion());
    const save = jest.spyOn(api, 'setItemAsync').mockRejectedValueOnce(new Error('phone locked'));
    const store = createChunkedSecureStore(api);
    await expect(store.setItem('key', next)).rejects.toThrow('phone locked');
    expect(await store.getItem('key')).toBe(old);
    save.mockRestore();
    await store.setItem('key', next);
    expect(await store.getItem('key')).toBe(next);
  });

  it('takes the last of two renewals at the same time, never a mix', async () => {
    const { api, values } = fakeSecureStore(fromOlderVersion());
    const store = createChunkedSecureStore(api);
    await Promise.all([store.setItem('key', next), store.setItem('key', 'x'.repeat(4000))]);
    expect(await store.getItem('key')).toBe('x'.repeat(4000));
    expect(values.size).toBe(4);
  });
});
