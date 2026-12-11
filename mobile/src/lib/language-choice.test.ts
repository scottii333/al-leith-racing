import Storage from 'expo-sqlite/kv-store';

import {
  getLanguageChoice,
  markLanguageReload,
  parseLanguageChoice,
  RELOAD_NOTE_LASTS_MS,
  saveLanguageChoice,
  takeLanguageReload,
} from './language-choice';

jest.mock('expo-sqlite/kv-store', () => {
  const saved = new Map<string, string>();
  return {
    getItemSync: jest.fn((key: string) => saved.get(key) ?? null),
    setItemSync: jest.fn((key: string, value: string) => saved.set(key, value)),
    removeItemSync: jest.fn((key: string) => saved.delete(key)),
  };
});

describe('parseLanguageChoice', () => {
  it('keeps English or Arabic', () => {
    expect(parseLanguageChoice('en')).toBe('en');
    expect(parseLanguageChoice('ar')).toBe('ar');
  });

  it('follows the phone when nothing, or something unknown, was saved', () => {
    expect(parseLanguageChoice(null)).toBe('phone');
    expect(parseLanguageChoice('phone')).toBe('phone');
    expect(parseLanguageChoice('fr')).toBe('phone');
  });
});

describe('saveLanguageChoice', () => {
  it('saves the choice and gives it back at once, without a restart', () => {
    saveLanguageChoice('ar');
    expect(Storage.setItemSync).toHaveBeenCalledWith('language', 'ar');
    expect(getLanguageChoice()).toBe('ar');
  });
});

describe('takeLanguageReload', () => {
  it('is false on a normal start', () => {
    expect(takeLanguageReload()).toBe(false);
  });

  it('is true once after a language reload, then forgotten', () => {
    markLanguageReload();
    expect(takeLanguageReload()).toBe(true);
    expect(takeLanguageReload()).toBe(false);
  });

  it('ignores a note left by a reload that never happened, so Face ID is still asked', () => {
    markLanguageReload(1000);
    expect(takeLanguageReload(1000 + RELOAD_NOTE_LASTS_MS + 1)).toBe(false);
    expect(Storage.getItemSync('language-reload')).toBeNull();
  });

  it('ignores a note that is not a time, such as one written by an older version', () => {
    Storage.setItemSync('language-reload', '1');
    expect(takeLanguageReload(Date.now())).toBe(false);
    Storage.setItemSync('language-reload', 'soon');
    expect(takeLanguageReload()).toBe(false);
  });
});
