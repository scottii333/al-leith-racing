import Storage from 'expo-sqlite/kv-store';

import { getSeenWins, parseSeenWins, saveSeenWins } from './seen-wins';

jest.mock('expo-sqlite/kv-store', () => ({
  getItemSync: jest.fn(() => null),
  setItemSync: jest.fn(),
}));

describe('parseSeenWins', () => {
  it('reads a saved list of slugs', () => {
    expect(parseSeenWins('["a","b"]')).toEqual(['a', 'b']);
    expect(parseSeenWins('[]')).toEqual([]);
  });

  it('means "nothing saved" for nothing, or for a damaged or unexpected value', () => {
    expect(parseSeenWins(null)).toBeUndefined();
    expect(parseSeenWins('not json')).toBeUndefined();
    expect(parseSeenWins('{"a":1}')).toBeUndefined();
    expect(parseSeenWins('[1,2]')).toBeUndefined();
  });
});

describe('seen wins on the phone', () => {
  it('is nothing on a fresh phone', () => {
    expect(getSeenWins()).toBeUndefined();
  });

  it('reads what an earlier start of the app saved', () => {
    jest.isolateModules(() => {
      const storage = jest.requireMock<{ getItemSync: jest.Mock }>('expo-sqlite/kv-store');
      storage.getItemSync.mockReturnValueOnce('["a","b"]');
      const started = jest.requireActual<{ getSeenWins: typeof getSeenWins }>('./seen-wins');
      expect(started.getSeenWins()).toEqual(['a', 'b']);
      expect(storage.getItemSync).toHaveBeenCalledWith('visitor-seen-wins');
    });
  });

  it('keeps what was saved and gives it back at once', () => {
    saveSeenWins(['a', 'b']);
    expect(Storage.setItemSync).toHaveBeenCalledWith('visitor-seen-wins', '["a","b"]');
    expect(getSeenWins()).toEqual(['a', 'b']);
  });

  it('keeps the number down for this run even when saving to storage fails', () => {
    (Storage.setItemSync as jest.Mock).mockImplementationOnce(() => {
      throw new Error('disk full');
    });
    expect(() => saveSeenWins(['c'])).not.toThrow();
    expect(getSeenWins()).toEqual(['c']);
  });
});
