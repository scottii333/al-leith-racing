import { buildPublicViews } from '@/features/public-content/public-views';
import { findWin } from '@/features/public-content/select-public';
import { SNAPSHOT } from '@/lib/content/snapshot';

import { shareText } from './use-share-win';

describe('shareText', () => {
  const win = findWin(buildPublicViews(SNAPSHOT, 'en').wins, 'yechance');
  const arabic = findWin(buildPublicViews(SNAPSHOT, 'ar').wins, 'yechance');

  it('names the horse, race, racecourse and date in English', () => {
    expect(win && shareText(win, 'en')).toBe(
      "Miss Yechance wins the Prix de l'Abbaye de Longchamp at ParisLongchamp, 4 Oct 2026. Al Leith Racing",
    );
  });

  it('says "the" once for a race whose name starts with it', () => {
    const ghaf = win && { ...win, race: 'The Ghaf Tree Stakes' };
    expect(ghaf && shareText(ghaf, 'en')).toContain('wins the Ghaf Tree Stakes at ');
  });

  it('keeps the brand name untranslated in Arabic', () => {
    expect(arabic && shareText(arabic, 'ar')).toMatch(/Al Leith Racing$/);
  });
});
