import { parseLanguageChoice } from './language-choice';

jest.mock('expo-sqlite/kv-store', () => ({ getItemSync: jest.fn(), setItemSync: jest.fn() }));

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
