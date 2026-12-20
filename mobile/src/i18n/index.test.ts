import { resolveLanguage, translateIfPresent, translate, type MessageKey } from './index';

jest.mock('expo-sqlite/kv-store', () => ({ getItemSync: jest.fn(), setItemSync: jest.fn() }));

describe('translate', () => {
  it('returns English words for English', () => {
    expect(translate('en', 'signIn.submit')).toBe('Sign in');
  });

  it('returns Arabic words for Arabic', () => {
    const arabic = translate('ar', 'signIn.submit');
    expect(arabic).not.toBe('Sign in');
    expect(arabic).toMatch(/[؀-ۿ]/);
  });

  it('shows the key itself when a word does not exist, instead of a blank', () => {
    // @ts-expect-error The key is wrong on purpose to test the fallback.
    const missing: MessageKey = 'no.such.word';
    expect(translate('en', missing)).toBe('no.such.word');
  });

  it('fills in names inside a sentence', () => {
    expect(translate('en', 'home.headline', { horse: 'Spareo', venue: 'Toulouse' })).toBe(
      'Spareo wins at Toulouse',
    );
  });

  it('leaves a name that was not given as it is', () => {
    expect(translate('en', 'home.headline', { horse: 'Spareo' })).toBe('Spareo wins at {venue}');
  });
});

describe('translateIfPresent', () => {
  it('gives a word that exists', () => {
    expect(translateIfPresent('en', 'signIn.submit')).toBe('Sign in');
  });

  it('gives nothing for a word that does not exist, so a screen can leave it out', () => {
    expect(translateIfPresent('en', 'no.such.word')).toBeUndefined();
    expect(translateIfPresent('ar', 'no.such.word')).toBeUndefined();
  });
});

describe('resolveLanguage', () => {
  it("uses the member's choice over the phone's language", () => {
    expect(resolveLanguage('ar', 'en')).toBe('ar');
    expect(resolveLanguage('en', 'ar')).toBe('en');
  });

  it("follows the phone when the choice is 'phone', with English for every language but Arabic", () => {
    expect(resolveLanguage('phone', 'ar')).toBe('ar');
    expect(resolveLanguage('phone', 'fr')).toBe('en');
    expect(resolveLanguage('phone', undefined)).toBe('en');
  });
});
