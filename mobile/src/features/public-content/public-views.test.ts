import { buildPublicViews } from '@/features/public-content/public-views';
import { findMember, findWin } from '@/features/public-content/select-public';
import { type Language, translate, translateIfPresent } from '@/i18n';
import { SNAPSHOT } from '@/lib/content/snapshot';
import { getTeam } from '@/lib/data/team';
import { horsesOf } from '@/lib/data/team-horses';
import { getAllWins } from '@/lib/data/wins';

const LANGUAGES: readonly Language[] = ['en', 'ar'];
const word = (language: Language, key: string) => translateIfPresent(language, key);

describe('the public views match the words and facts the app held before', () => {
  it.each(LANGUAGES)('shows every win as before, in %s', (language) => {
    const { wins } = buildPublicViews(SNAPSHOT, language);
    expect(wins).toHaveLength(getAllWins().length);
    for (const old of getAllWins()) {
      const win = findWin(wins, old.key);
      const key = `wins.${old.key}`;
      expect({
        key: old.key,
        view: win && [win.horse, win.isoDate, win.country, win.grade],
      }).toEqual({
        key: old.key,
        view: [old.horse, old.isoDate, old.country, old.grade],
      });
      expect(win).toMatchObject({
        race: word(language, `${key}.race`),
        venue: word(language, `${key}.venue`),
        category: word(language, `${key}.category`),
        alt: word(language, `${key}.alt`),
        detail: word(language, `${key}.detail`),
        newsAlt: old.newsPhoto ? word(language, `${key}.newsAlt`) : undefined,
      });
      expect(win?.trainers).toHaveLength(old.trainers.length);
      expect(Boolean(win?.photo)).toBe(true);
      expect(Boolean(win?.newsPhoto)).toBe(Boolean(old.newsPhoto));
      expect(win?.focus).toEqual(old.focus);
    }
  });

  it.each(LANGUAGES)('shows every race fact as before, in %s', (language) => {
    const { wins } = buildPublicViews(SNAPSHOT, language);
    // The one surface word of the old data ("Good-soft turf") is now "Turf (good-soft)".
    const rewritten = ['spareo'];
    for (const old of getAllWins().filter((one) => !rewritten.includes(one.key))) {
      const win = findWin(wins, old.key);
      const fact = (name: string) => word(language, `wins.${old.key}.facts.${name}`);
      expect({ key: old.key, facts: win?.facts }).toEqual({
        key: old.key,
        facts: {
          jockey: fact('jockey'),
          distance: fact('distance'),
          time: fact('time'),
          margin: fact('margin'),
          odds: fact('odds'),
          surface: fact('surface'),
          field: fact('field'),
          prize: fact('prize'),
        },
      });
    }
  });

  it('names a trainer outside the team as before', () => {
    for (const language of LANGUAGES) {
      const { wins } = buildPublicViews(SNAPSHOT, language);
      for (const old of getAllWins().filter((one) => one.trainers.length === 0)) {
        expect(findWin(wins, old.key)?.otherTrainer).toBe(
          word(language, `wins.${old.key}.facts.trainer`),
        );
      }
    }
  });

  it.each(LANGUAGES)('shows every trainer as before, in %s', (language) => {
    const { team } = buildPublicViews(SNAPSHOT, language);
    expect(team).toHaveLength(getTeam().length);
    for (const old of getTeam()) {
      const member = findMember(team, old.key);
      const key = `team.members.${old.key}`;
      expect(member).toMatchObject({
        country: old.country,
        knownFor: old.knownFor,
        name: word(language, `${key}.name`),
        role: word(language, `${key}.role`),
        bio: word(language, `${key}.bio`),
      });
      expect(Boolean(member?.photo)).toBe(Boolean(old.photo));
      expect(member?.horses).toEqual(horsesOf(old.key));
    }
  });

  it('shows the numbers as before', () => {
    expect(buildPublicViews(SNAPSHOT, 'en').facts).toBe(SNAPSHOT.stableFacts);
  });
});

describe('how the facts are written', () => {
  const english = buildPublicViews(SNAPSHOT, 'en').wins;
  const arabic = buildPublicViews(SNAPSHOT, 'ar').wins;

  it('writes the surface with its going in brackets', () => {
    expect(findWin(english, 'spareo')?.facts.surface).toBe('Turf (good-soft)');
    expect(findWin(arabic, 'spareo')?.facts.surface).toBe('عشب (جيد لين)');
  });

  it('writes the prize and the field in the plural of each language', () => {
    expect(findWin(arabic, 'alLaith2026')?.facts).toMatchObject({
      prize: '300 ألف درهم للفائز',
      field: '16 متسابقًا',
    });
    expect(findWin(arabic, 'warrior')?.facts).toMatchObject({
      prize: '43,200 درهم للفائز',
      field: '5 متسابقين',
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
  it.each(LANGUAGES)('is the newest win, as before, in %s', (language) => {
    const [latest] = buildPublicViews(SNAPSHOT, language).wins;
    const [before] = getAllWins();
    expect(latest?.key).toBe(findWin(buildPublicViews(SNAPSHOT, language).wins, before?.key)?.key);
    expect(latest?.venue).toBe(word(language, `wins.${before?.key}.venue`));
    expect(latest?.horse).toBe(before?.horse);
    expect(Boolean(latest?.newsPhoto)).toBe(Boolean(before?.newsPhoto));
  });
});
