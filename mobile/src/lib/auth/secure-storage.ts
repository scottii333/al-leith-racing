/** The three things the sign-in library needs from a store. */
export type KeyValueStore = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

/** What the phone's secure store offers (expo-secure-store), passed in so it can be tested. */
export type SecureStoreApi = {
  /** The iPhone setting that keeps a value out of every copy made for another phone. */
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: number;
  getItemAsync: (key: string) => Promise<string | null>;
  setItemAsync: (
    key: string,
    value: string,
    options: { keychainAccessible: number },
  ) => Promise<void>;
  deleteItemAsync: (key: string) => Promise<void>;
};

/** Some iPhone versions refuse secure values above about 2048 bytes, so each piece stays well below. */
export const CHUNK_SIZE = 1800;

/** Secure store names allow only letters, numbers, ".", "-" and "_". */
function safeKey(key: string): string {
  return key.replace(/[^A-Za-z0-9._-]/g, '_');
}

/** Cuts a value into pieces of at most `size` characters. An empty value is one empty piece. */
export function splitIntoChunks(value: string, size = CHUNK_SIZE): string[] {
  if (value.length === 0) return [''];
  const chunks: string[] = [];
  for (let start = 0; start < value.length; start += size) {
    chunks.push(value.slice(start, start + size));
  }
  return chunks;
}

/** Every pass has two places for its pieces, used in turn; `''` is the only one older versions knew. */
type Place = '' | 'b';
const PLACES: readonly Place[] = ['', 'b'];

/** The count names the place in use, such as `3` or `b3`. */
const COUNT = /^(b?)([1-9]\d*)$/;

/** Saves one value on this phone only: a backup never carries a sign-in to another phone. */
function save(secure: SecureStoreApi, name: string, value: string): Promise<void> {
  return secure.setItemAsync(name, value, {
    keychainAccessible: secure.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

/** Does one job after the other, so a read never lands in the middle of a write. */
function createQueue() {
  let last: Promise<unknown> = Promise.resolve();
  return <T>(job: () => Promise<T>): Promise<T> => {
    const result = last.then(job);
    last = result.catch(() => undefined);
    return result;
  };
}

/** The pieces of one pass in one of its two places. */
function piecesIn(secure: SecureStoreApi, key: string, place: Place) {
  const name = (index: number) => `${safeKey(key)}.${place}${index}`;

  return {
    async read(count: number): Promise<string | null> {
      const pieces = await Promise.all(
        Array.from({ length: count }, (_, index) => secure.getItemAsync(name(index))),
      );
      // A missing piece means the pass is broken: treat it as signed out rather than use half of it.
      return pieces.every((piece) => piece !== null) ? pieces.join('') : null;
    },

    async write(chunks: string[]): Promise<void> {
      for (const [index, chunk] of chunks.entries()) await save(secure, name(index), chunk);
    },

    /** Deletes the pieces after the first `keep`, last one first, so a stop midway never hides one. */
    async tidy(keep: number, known = keep): Promise<void> {
      let end = known;
      while (typeof (await secure.getItemAsync(name(end))) === 'string') end += 1;
      for (; end > keep; end -= 1) await secure.deleteItemAsync(name(end - 1));
    },
  };
}

/**
 * Keeps the sign-in pass in the phone's Keychain (iPhone) or Keystore (Android), split into small
 * pieces with a count. Everything stays in secure storage; nothing goes to plain app storage.
 */
export function createChunkedSecureStore(secure: SecureStoreApi): KeyValueStore {
  const inTurn = createQueue();
  const countKey = (key: string) => `${safeKey(key)}.count`;

  async function inUse(key: string): Promise<{ place: Place; count: number } | undefined> {
    const match = COUNT.exec((await secure.getItemAsync(countKey(key))) ?? '');
    return match ? { place: match[1] === 'b' ? 'b' : '', count: Number(match[2]) } : undefined;
  }

  async function read(key: string) {
    const kept = await inUse(key);
    return kept ? piecesIn(secure, key, kept.place).read(kept.count) : null;
  }

  async function write(key: string, value: string) {
    const old = await inUse(key);
    const place: Place = old?.place === '' ? 'b' : '';
    const chunks = splitIntoChunks(value);
    const fresh = piecesIn(secure, key, place);
    await fresh.write(chunks);
    // This one small write swaps the old pass for the new one (issue #555).
    await save(secure, countKey(key), `${place}${chunks.length}`);
    // The new pass is in use already; what cannot be deleted now goes with a later write.
    await fresh.tidy(chunks.length).catch(() => undefined);
    const other = piecesIn(secure, key, place === '' ? 'b' : '');
    await other.tidy(0, old?.count).catch(() => undefined);
  }

  async function remove(key: string) {
    const old = await inUse(key);
    // The count goes first: without it the pass is gone at once, even if the app closes here.
    await secure.deleteItemAsync(countKey(key));
    for (const place of PLACES) {
      const known = old?.place === place ? old.count : 0;
      // A piece that stays must not stop the sign-out, which still has to cancel the pass.
      await piecesIn(secure, key, place)
        .tidy(0, known)
        .catch(() => undefined);
    }
  }

  return {
    getItem: (key) => inTurn(() => read(key)),
    setItem: (key, value) => inTurn(() => write(key, value)),
    removeItem: (key) => inTurn(() => remove(key)),
  };
}
