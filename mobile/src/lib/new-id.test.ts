import { uuid } from '@/lib/api/read';
import { newClientId } from '@/lib/new-id';

describe('newClientId', () => {
  it('makes an id our server accepts, and a different one each time', () => {
    const first = newClientId();
    expect(uuid(first)).toBe(first);
    expect(newClientId()).not.toBe(first);
  });

  it('still makes one when the phone has no random source', () => {
    const real = globalThis.crypto;
    Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true });
    try {
      const id = newClientId();
      expect(uuid(id)).toBe(id);
    } finally {
      Object.defineProperty(globalThis, 'crypto', { value: real, configurable: true });
    }
  });
});
