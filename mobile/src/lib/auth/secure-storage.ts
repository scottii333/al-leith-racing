/** The three things the sign-in library needs from a store. */
export type KeyValueStore = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

/** What the phone's secure store offers (expo-secure-store), passed in so it can be tested. */
export type SecureStoreApi = {
  getItemAsync: (key: string) => Promise<string | null>;
  setItemAsync: (key: string, value: string) => Promise<void>;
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

/**
 * Keeps the sign-in pass in the phone's Keychain (iPhone) or Keystore (Android), split into small
 * pieces with a count. Everything stays in secure storage; nothing goes to plain app storage.
 */
export function createChunkedSecureStore(secure: SecureStoreApi): KeyValueStore {
  const countKey = (key: string) => `${safeKey(key)}.count`;
  const pieceKey = (key: string, index: number) => `${safeKey(key)}.${index}`;

  async function removeItem(key: string) {
    const count = Number(await secure.getItemAsync(countKey(key))) || 0;
    await Promise.all(
      Array.from({ length: count }, (_, index) => secure.deleteItemAsync(pieceKey(key, index))),
    );
    await secure.deleteItemAsync(countKey(key));
  }

  async function getItem(key: string) {
    const count = Number(await secure.getItemAsync(countKey(key)));
    if (!Number.isInteger(count) || count <= 0) return null;
    const pieces = await Promise.all(
      Array.from({ length: count }, (_, index) => secure.getItemAsync(pieceKey(key, index))),
    );
    // A missing piece means the pass is broken: treat it as signed out rather than use half of it.
    return pieces.every((piece) => piece !== null) ? pieces.join('') : null;
  }

  async function setItem(key: string, value: string) {
    await removeItem(key);
    const chunks = splitIntoChunks(value);
    await Promise.all(
      chunks.map((chunk, index) => secure.setItemAsync(pieceKey(key, index), chunk)),
    );
    await secure.setItemAsync(countKey(key), String(chunks.length));
  }

  return { getItem, setItem, removeItem };
}
