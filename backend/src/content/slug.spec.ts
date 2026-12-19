import { SLUG, SLUG_MAX, slugBase, slugCandidate, uniqueSlug } from './slug.js';

describe('slugBase', () => {
  it('makes small letters and hyphens, and drops accents', () => {
    expect(slugBase('Étoile  du Nord')).toBe('etoile-du-nord');
    expect(slugBase("  Al Haadi's Cup!  ")).toBe('al-haadi-s-cup');
  });

  it('falls back to a plain word when nothing Latin is left, as with Arabic', () => {
    expect(slugBase('سباق الدرع')).toBe('item');
    expect(slugBase('سباق', 'win')).toBe('win');
    expect(slugBase('')).toBe('item');
  });

  it('keeps the Latin part of a mixed name', () => {
    expect(slugBase('Karl Burke كارل')).toBe('karl-burke');
  });

  it('is short and never ends in a hyphen', () => {
    const base = slugBase(`${'word '.repeat(40)}`);
    expect(base.length).toBeLessThanOrEqual(70);
    expect(base.endsWith('-')).toBe(false);
    expect(SLUG.test(base)).toBe(true);
  });
});

describe('slugCandidate and uniqueSlug', () => {
  it('uses the base first, then adds a number', () => {
    expect(slugCandidate('karl-burke', 1)).toBe('karl-burke');
    expect(slugCandidate('karl-burke', 2)).toBe('karl-burke-2');
    expect(slugCandidate('karl-burke', 12)).toBe('karl-burke-12');
  });

  it('stays within the limit with a long base', () => {
    const base = 'a'.repeat(70);
    const slug = slugCandidate(`${base}-b`.slice(0, 80), 123);
    expect(slug.length).toBeLessThanOrEqual(SLUG_MAX);
    expect(SLUG.test(slug)).toBe(true);
  });

  it('skips the taken ones', () => {
    expect(uniqueSlug('x', new Set())).toBe('x');
    expect(uniqueSlug('x', new Set(['x', 'x-2']))).toBe('x-3');
  });

  it('never makes a slug the pattern refuses', () => {
    for (const text of ['A', '1', 'a--b', '---', 'Ünï Çode', '٣٤٥']) {
      const base = slugBase(text);
      expect(SLUG.test(slugCandidate(base, 2))).toBe(true);
    }
  });
});
