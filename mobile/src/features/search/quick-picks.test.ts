import { buildPublicViews, type PublicTrainer } from '@/features/public-content/public-views';
import { SNAPSHOT } from '@/lib/content/snapshot';

import { getQuickPicks, QUICK_PICK_LIMIT } from './quick-picks';

const viewsEn = buildPublicViews(SNAPSHOT, 'en');
const viewsAr = buildPublicViews(SNAPSHOT, 'ar');
const englishVenueOf = new Map(SNAPSHOT.wins.map((win) => [win.slug, win.racecourseEn]));
const englishVenue = (win: { key: string }) => englishVenueOf.get(win.key);

const english = getQuickPicks(viewsEn.wins, viewsEn.team, englishVenue);
const arabic = getQuickPicks(viewsAr.wins, viewsAr.team, englishVenue);
const names = (picks: readonly { words: string }[]) => picks.map((pick) => pick.words);

describe('getQuickPicks: horses', () => {
  it('puts the horses with the most wins first', () => {
    expect(names(english.horses).slice(0, 3)).toEqual(['Miss Yechance', 'Al Laith', 'Antrim']);
  });

  it('breaks a tie with the newest win, and shows that win’s photo', () => {
    const one = viewsEn.wins.filter((win) => /^(ezz-al-leith|al-leith-shadow)-/.test(win.key));
    const picks = getQuickPicks(one, [], englishVenue);
    const shadow = one.find((win) => win.key.startsWith('al-leith-shadow'));
    expect(names(picks.horses)).toEqual(['Al Leith Shadow', 'Ezz Al Leith']);
    expect(picks.horses[0]?.photo).toBe(shadow?.thumb);
  });

  it('takes an older win’s photo while a horse’s newest win has none yet', () => {
    const newest = viewsEn.wins[0]!;
    const bare = { ...newest, key: 'bare', thumb: undefined };
    const older = { ...newest, key: 'older' };
    expect(getQuickPicks([bare, older], [], englishVenue).horses[0]?.photo).toBe(older.thumb);
    const none = getQuickPicks([bare], [], englishVenue).horses[0];
    expect(none?.photo).toBeUndefined();
    expect(none?.place).toBeUndefined();
  });

  it('keeps horse names as written in Arabic too', () => {
    expect(names(arabic.horses)).toEqual(names(english.horses));
  });
});

describe('getQuickPicks: trainers', () => {
  it('follows the Team order and leaves out a trainer without a portrait', () => {
    const withPortrait = viewsEn.team.filter((member) => member.thumb !== undefined);
    expect(english.trainers).toHaveLength(QUICK_PICK_LIMIT);
    expect(names(english.trainers)).toEqual(
      withPortrait.slice(0, QUICK_PICK_LIMIT).map((member) => member.name),
    );
    expect(english.trainers.every((pick) => pick.photo !== undefined)).toBe(true);
  });

  it('skips a trainer with no portrait even when they come first', () => {
    const team = viewsEn.team;
    const noPortrait: PublicTrainer = { ...team[0]!, thumb: undefined, name: 'No Portrait' };
    const picks = getQuickPicks([], [noPortrait, ...team.slice(0, 2)], englishVenue);
    expect(names(picks.trainers)).not.toContain('No Portrait');
    expect(picks.trainers).toHaveLength(2);
  });

  it('uses the Arabic names from the words file', () => {
    const first = viewsAr.team.find((member) => member.thumb !== undefined);
    expect(arabic.trainers[0]?.words).toBe(first?.name);
    expect(arabic.trainers[0]?.words).toMatch(/\p{Script=Arabic}/u);
  });
});

describe('getQuickPicks: places', () => {
  it('lists each racecourse once, the most wins first', () => {
    expect(names(english.places).slice(0, 3)).toEqual(['Meydan', 'Abu Dhabi', 'Jebel Ali']);
    expect(new Set(names(english.places)).size).toBe(english.places.length);
  });

  it('marks every place, so only a place is drawn with a pin', () => {
    expect(english.places.every((pick) => pick.place)).toBe(true);
    expect([...english.horses, ...english.trainers].some((pick) => pick.place)).toBe(false);
  });

  it('gives a UAE racecourse its colour, in Arabic too, and leaves other places plain', () => {
    const courses = (picks: typeof english.places) => picks.map((pick) => pick.course);
    expect(courses(english.places).slice(0, 3)).toEqual(['meydan', 'abudhabi', 'jebelali']);
    expect(courses(arabic.places)).toEqual(courses(english.places));
    const southwell = english.places.find((pick) => pick.words === 'Southwell');
    expect(southwell).toEqual({ words: 'Southwell', place: true });
  });

  it('uses the Arabic place names from the words file', () => {
    expect(names(arabic.places).slice(0, 3)).toEqual(['ميدان', 'أبوظبي', 'جبل علي']);
  });
});

describe('getQuickPicks: limits', () => {
  it('shows at most six chips in each section', () => {
    expect(english.horses).toHaveLength(QUICK_PICK_LIMIT);
    expect(english.places).toHaveLength(QUICK_PICK_LIMIT);
  });

  it('shows nothing when there are no wins and no team', () => {
    expect(getQuickPicks([], [], englishVenue)).toEqual({ horses: [], trainers: [], places: [] });
  });
});
