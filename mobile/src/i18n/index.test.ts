import { translateIfPresent, translate, type MessageKey } from './index';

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
    expect(translateIfPresent('en', 'wins.yechance.facts.distance')).toBe('1,000m');
  });

  it('gives nothing for a word an item does not have', () => {
    expect(translateIfPresent('en', 'wins.thunder.facts.odds')).toBeUndefined();
  });
});
