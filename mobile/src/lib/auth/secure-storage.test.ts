import {
  CHUNK_SIZE,
  createChunkedSecureStore,
  splitIntoChunks,
  type SecureStoreApi,
} from '@/lib/auth/secure-storage';

/** A pretend secure store that remembers values in memory and refuses big ones like old iPhones. */
function fakeSecureStore() {
  const values = new Map<string, string>();
  const api: SecureStoreApi = {
    getItemAsync: async (key) => values.get(key) ?? null,
    setItemAsync: async (key, value) => {
      if (value.length > 2048) throw new Error('too large');
      if (!/^[A-Za-z0-9._-]+$/.test(key)) throw new Error('bad key');
      values.set(key, value);
    },
    deleteItemAsync: async (key) => {
      values.delete(key);
    },
  };
  return { api, values };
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
    expect([...values.keys()].sort()).toEqual(['key.0', 'key.count']);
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
