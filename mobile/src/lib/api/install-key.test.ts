import { installKey, type KeyStore } from './install-key';

jest.mock('react-native-get-random-values', () => ({}));

function store(start: string | null = null) {
  let kept = start;
  const parts: KeyStore = {
    getItemAsync: async () => kept,
    setItemAsync: async (_name, value) => {
      kept = value;
    },
  };
  return { parts, kept: () => kept };
}

describe('installKey', () => {
  it('makes a key once, keeps it and gives the same one after', async () => {
    const { parts, kept } = store();

    const first = await installKey(parts);

    expect(first).toMatch(/^[0-9a-f]{64}$/);
    expect(kept()).toBe(first);
    expect(await installKey(parts)).toBe(first);
  });

  it('replaces something that is not a key', async () => {
    const { parts, kept } = store('broken');

    expect(await installKey(parts)).toMatch(/^[0-9a-f]{64}$/);
    expect(kept()).not.toBe('broken');
  });

  it('gives nothing when the phone cannot keep a key', async () => {
    const broken: KeyStore = {
      getItemAsync: async () => null,
      setItemAsync: async () => {
        throw new Error('full');
      },
    };

    expect(await installKey(broken)).toBeUndefined();
  });
});
