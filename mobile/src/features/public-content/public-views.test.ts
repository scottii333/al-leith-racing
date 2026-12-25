import { buildPublicViews } from '@/features/public-content/public-views';
import { findWin } from '@/features/public-content/select-public';
import { type Language, translate } from '@/i18n';
import { SNAPSHOT } from '@/lib/content/snapshot';

const LANGUAGES: readonly Language[] = ['en', 'ar'];
const pick = (language: Language, en?: string | null, ar?: string | null) =>
  (language === 'ar' ? ar : en) ?? undefined;

describe('the public views show the bundled content', () => {
  it.each(LANGUAGES)('shows every win with its words and photos, in %s', (language) => {
    const { wins } = buildPublicViews(SNAPSHOT, language);
    expect(wins).toHaveLength(SNAPSHOT.wins.length);
    SNAPSHOT.wins.forEach((win, index) => {
      const view = wins[index];
      const horse = SNAPSHOT.horses.find((one) => one.id === win.horseId);
      expect(view).toMatchObject({
        key: win.slug,
        horse: horse?.name,
        isoDate: win.raceDate,
        country: win.country,
        race: pick(language, win.raceNameEn, win.raceNameAr),
        venue: pick(language, win.racecourseEn, win.racecourseAr),
        category: pick(language, win.categoryEn, win.categoryAr),
        alt: pick(language, win.photoAltEn, win.photoAltAr),
        detail: pick(language, win.reportEn, win.reportAr),
      });
      expect(view?.grade).toBe(win.grade);
      expect(view?.trainers).toHaveLength(win.trainerIds.length);
      expect(Boolean(view?.photo)).toBe(true);
    });
  });

  it('shows a second photo only on a win that has one, with its words', () => {
    const { wins } = buildPublicViews(SNAPSHOT, 'en');
    const withSecond = wins.filter((win) => win.newsPhoto);
    expect(withSecond.length).toBeGreaterThan(0);
    for (const win of withSecond) expect(win.newsAlt).toBeTruthy();
  });

  it.each(LANGUAGES)('shows every trainer with their words and horses, in %s', (language) => {
    const { team } = buildPublicViews(SNAPSHOT, language);
    expect(team).toHaveLength(SNAPSHOT.trainers.length);
    SNAPSHOT.trainers.forEach((trainer, index) => {
      expect(team[index]).toMatchObject({
        key: trainer.slug,
        country: trainer.country,
        name: language === 'ar' ? trainer.fullNameAr : trainer.fullName,
        bio: pick(language, trainer.bioEn, trainer.bioAr),
      });
      expect(team[index]?.horses).toHaveLength(trainer.horseIds.length);
    });
  });

  it('shows the numbers of the content', () => {
    expect(buildPublicViews(SNAPSHOT, 'en').facts).toBe(SNAPSHOT.stableFacts);
  });
});

describe('how the facts are written', () => {
  const english = buildPublicViews(SNAPSHOT, 'en').wins;
  const arabic = buildPublicViews(SNAPSHOT, 'ar').wins;

  it('writes the surface with its going in brackets', () => {
    expect(findWin(english, 'spareo')?.facts.surface).toBe('Turf (good-soft)');
    expect(findWin(arabic, 'spareo')?.facts.surface).toBe('عشبية (جيدة إلى لينة)');
  });

  it('writes the prize in full digits and the field in the plural of each language', () => {
    expect(findWin(arabic, 'alLaith2026')?.facts).toMatchObject({
      prize: '300,000 درهم للفائز',
      field: '16 حصانًا',
    });
    expect(findWin(arabic, 'warrior')?.facts).toMatchObject({
      prize: '43,200 درهم للفائز',
      field: '5 خيول',
    });
    expect(findWin(english, 'alLaith2026')?.facts.prize).toBe('AED 300,000 to the winner');
  });

  it('puts the word of the language on a favourite and leaves other odds alone', () => {
    expect(findWin(english, 'ezz')?.facts.odds).toBe('11/10 favourite');
    expect(findWin(arabic, 'ezz')?.facts.odds).toBe('11/10 (المرشح الأول)');
    expect(findWin(arabic, 'yechance')?.facts.odds).toBe('8/1');
  });

  it('leaves out a fact the win does not have', () => {
    expect(findWin(english, 'yechanceYork')?.facts.prize).toBeUndefined();
    expect(translate('en', 'report.prize', { amount: '1' })).toBe('AED 1 to the winner');
  });
});

describe('what the server can change', () => {
  it('shows a win with the horse, words and photo focus of the answer', () => {
    const [first] = SNAPSHOT.wins;
    const wins = buildPublicViews(
      { ...SNAPSHOT, wins: [{ ...first!, raceNameEn: 'A new race', photoFocusX: 30 }] },
      'en',
    ).wins;
    expect(wins[0]).toMatchObject({ race: 'A new race', focus: { left: '30%' } });
  });

  it('shows a win without a photo as no photo, so the screen keeps its tinted box', () => {
    const [first] = SNAPSHOT.wins;
    const wins = buildPublicViews(
      { ...SNAPSHOT, wins: [{ ...first!, slug: 'a-new-win-2027' }] },
      'en',
    ).wins;
    expect(wins[0]?.photo).toBeUndefined();
  });
});

describe('the photo behind Sign in and Unlock', () => {
  it.each(LANGUAGES)('is the newest win of the content, in %s', (language) => {
    const [latest] = buildPublicViews(SNAPSHOT, language).wins;
    const [newest] = SNAPSHOT.wins;
    expect(latest?.key).toBe(newest?.slug);
    expect(latest?.venue).toBe(pick(language, newest?.racecourseEn, newest?.racecourseAr));
    expect(Boolean(latest?.photo)).toBe(true);
  });
});
