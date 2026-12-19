import { BuiltAnswerCache, CACHE_LIFE_MS } from './public-content.cache.js';

describe('The kept public answer', () => {
  it('gives the body back for the same tag', () => {
    const cache = new BuiltAnswerCache(() => 0);
    cache.set('"a"', 'body');
    expect(cache.get('"a"')).toBe('body');
  });

  it('forgets it when the tag changed', () => {
    const cache = new BuiltAnswerCache(() => 0);
    cache.set('"a"', 'body');
    expect(cache.get('"b"')).toBeUndefined();
  });

  it('forgets it after 30 minutes, so its photo links never run short', () => {
    let now = 0;
    const cache = new BuiltAnswerCache(() => now);
    cache.set('"a"', 'body');
    now = CACHE_LIFE_MS - 1;
    expect(cache.get('"a"')).toBe('body');
    now = CACHE_LIFE_MS;
    expect(cache.get('"a"')).toBeUndefined();
  });

  it('holds nothing at first', () => {
    expect(new BuiltAnswerCache().get('"a"')).toBeUndefined();
  });
});
