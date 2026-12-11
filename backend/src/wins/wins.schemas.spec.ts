import { createWinSchema } from './wins.schemas.js';

const win = {
  slug: 'test-stakes-win',
  horseId: '01938a52-7c00-7000-8000-000000000001',
  raceDate: '2025-03-01',
  country: 'uae',
  raceNameEn: 'Test Stakes',
  raceNameAr: 'سباق تجريبي',
  racecourseEn: 'Meydan',
  racecourseAr: 'ميدان',
  categoryEn: 'Group 3',
  categoryAr: 'الفئة الثالثة',
  reportEn: 'Won.',
  reportAr: 'فاز.',
};

describe('createWinSchema (R15, R16)', () => {
  it('accepts times as the race records write them', () => {
    for (const winningTime of ['1:12.90', '1:26.2', '55.08']) {
      expect(createWinSchema.safeParse({ ...win, winningTime }).success).toBe(
        true,
      );
    }
  });

  it('refuses a future date, a bad link, a bad time and words in one language only', () => {
    for (const change of [
      { raceDate: '2999-01-01' },
      { slug: 'Test Stakes' },
      { winningTime: '1:72.00' },
      { distanceEn: '5 furlongs' },
      { jockeyAr: 'فارس' },
      { photoAltEn: 'The horse after the line' },
    ]) {
      expect(createWinSchema.safeParse({ ...win, ...change }).success).toBe(
        false,
      );
    }
  });
});
