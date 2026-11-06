import { getWin } from '@/lib/data/wins';

import { shareText } from './use-share-win';

describe('shareText', () => {
  const win = getWin('yechance');

  it('names the horse, race, racecourse and date in English', () => {
    expect(win && shareText(win, 'en')).toBe(
      "Miss Yechance wins the Prix de l'Abbaye de Longchamp at ParisLongchamp, 4 Oct 2026. Al Leith Racing",
    );
  });

  it('keeps the brand name untranslated in Arabic', () => {
    expect(win && shareText(win, 'ar')).toMatch(/Al Leith Racing$/);
  });
});
