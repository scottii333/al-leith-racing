import { horsePageHref, trainerProfileHref } from './race-links';

describe('race page links', () => {
  it('opens the trainer account profile by its id', () => {
    expect(trainerProfileHref('8f14e45f-ceea-467f-a0e6-0d1f6c2b9a11')).toBe(
      '/members/member/8f14e45f-ceea-467f-a0e6-0d1f6c2b9a11',
    );
  });

  it('keeps an odd id inside the one path segment', () => {
    expect(trainerProfileHref('a/b?c')).toBe('/members/member/a%2Fb%3Fc');
  });

  it('gives no link when the race has no trainer id', () => {
    expect(trainerProfileHref(undefined)).toBeUndefined();
    expect(trainerProfileHref('')).toBeUndefined();
    expect(trainerProfileHref('   ')).toBeUndefined();
  });

  it('opens the horse page by its key, or nothing without one', () => {
    expect(horsePageHref('sample-star')).toBe('/members/horse/sample-star');
    expect(horsePageHref(undefined)).toBeUndefined();
    expect(horsePageHref('')).toBeUndefined();
  });
});
