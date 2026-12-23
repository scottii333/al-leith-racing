import 'react-native-get-random-values';

import * as SecureStore from 'expo-secure-store';

const NAME = 'alr.push.install-key';
const SHAPE = /^[0-9a-f]{64}$/;

export type KeyStore = Pick<typeof SecureStore, 'getItemAsync' | 'setItemAsync'>;

// Never copied to another phone by a backup, so two phones can never share a key.
const OPTIONS = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };

function fresh(): string {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * This install's own secret, which proves to our server that a push message request comes from this
 * phone (decision 0114). Nothing when the phone cannot keep it, so the phone is still registered.
 */
export async function installKey(store: KeyStore = SecureStore): Promise<string | undefined> {
  try {
    const kept = await store.getItemAsync(NAME, OPTIONS);
    if (kept && SHAPE.test(kept)) return kept;
    const made = fresh();
    await store.setItemAsync(NAME, made, OPTIONS);
    return made;
  } catch {
    return undefined;
  }
}
