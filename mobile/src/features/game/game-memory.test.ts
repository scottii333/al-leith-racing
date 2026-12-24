import Storage from 'expo-sqlite/kv-store';

import { loadGameMemory, saveGameMemory } from './game-memory';
import { MEMORY_LIMIT } from './game-messages';

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: { getItemSync: jest.fn(), setItem: jest.fn(() => Promise.resolve()) },
}));

const storage = jest.mocked(Storage);

describe('the game’s memory on the phone', () => {
  beforeEach(() => jest.clearAllMocks());

  it('keeps the best time and gives it back', () => {
    saveGameMemory({ best: 61.2 });
    expect(storage.setItem).toHaveBeenCalledWith('game', '{"best":61.2}');
    storage.getItemSync.mockReturnValue('{"best":61.2}');
    expect(loadGameMemory()).toEqual({ best: 61.2 });
  });

  it('never saves more than the limit', () => {
    saveGameMemory({ a: 'x'.repeat(MEMORY_LIMIT) });
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('starts fresh when the phone cannot read it', () => {
    storage.getItemSync.mockImplementation(() => {
      throw new Error('storage is broken');
    });
    expect(loadGameMemory()).toEqual({});
  });
});
