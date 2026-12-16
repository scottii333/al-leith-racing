import ar from '@/messages/ar.json';
import en from '@/messages/en.json';
import { getTeam, type TeamMember } from '@/lib/data/team';
import { getAllWins, type Win } from '@/lib/data/wins';

import { getQuickPicks, QUICK_PICK_LIMIT } from './quick-picks';

type Words = typeof en;

// The real translation files, so the Arabic picks are checked with the words the app shows.
function textsIn(words: Words) {
  return {
    venue: (win: Win) => words.wins[win.key].venue,
    trainerName: (member: TeamMember) => words.team.members[member.key].name,
  };
}

const english = getQuickPicks(getAllWins(), getTeam(), textsIn(en));
const arabic = getQuickPicks(getAllWins(), getTeam(), textsIn(ar));
const names = (picks: readonly { words: string }[]) => picks.map((pick) => pick.words);

describe('getQuickPicks: horses', () => {
  it('puts the horses with the most wins first', () => {
    expect(names(english.horses).slice(0, 3)).toEqual(['Miss Yechance', 'Al Laith', 'Antrim']);
  });

  it('breaks a tie with the newest win, and shows that win’s photo', () => {
    const one: Win[] = getAllWins().filter((win) => ['ezz', 'shadow'].includes(win.key));
    const picks = getQuickPicks(one, [], textsIn(en));
    const shadow = one.find((win) => win.key === 'shadow');
    expect(names(picks.horses)).toEqual(['Al Leith Shadow', 'Ezz Al Leith']);
    expect(picks.horses[0]?.photo).toBe(shadow?.thumb);
  });

  it('keeps horse names as written in Arabic too', () => {
    expect(names(arabic.horses)).toEqual(names(english.horses));
  });
});

describe('getQuickPicks: trainers', () => {
  it('follows the Team order and leaves out a trainer without a portrait', () => {
    const withPortrait = getTeam().filter((member) => member.thumb !== undefined);
    expect(english.trainers).toHaveLength(QUICK_PICK_LIMIT);
    expect(names(english.trainers)).toEqual(
      withPortrait.slice(0, QUICK_PICK_LIMIT).map((member) => en.team.members[member.key].name),
    );
    expect(english.trainers.every((pick) => pick.photo !== undefined)).toBe(true);
  });

  it('skips a trainer with no portrait even when they come first', () => {
    const team = getTeam();
    const noPortrait = team.find((member) => member.thumb === undefined);
    if (!noPortrait) throw new Error('The test needs a trainer without a portrait.');
    const picks = getQuickPicks([], [noPortrait, ...team.slice(0, 2)], textsIn(en));
    expect(names(picks.trainers)).not.toContain(en.team.members[noPortrait.key].name);
    expect(picks.trainers).toHaveLength(2);
  });

  it('uses the Arabic names from the words file', () => {
    expect(arabic.trainers[0]?.words).toBe(ar.team.members.burke.name);
  });
});

describe('getQuickPicks: places', () => {
  it('lists each racecourse once, the most wins first', () => {
    expect(names(english.places).slice(0, 3)).toEqual(['Meydan', 'Abu Dhabi', 'Jebel Ali']);
    expect(new Set(names(english.places)).size).toBe(english.places.length);
  });

  it('gives a UAE racecourse its colour, in Arabic too, and leaves other places plain', () => {
    const courses = (picks: typeof english.places) => picks.map((pick) => pick.course);
    expect(courses(english.places).slice(0, 3)).toEqual(['meydan', 'abudhabi', 'jebelali']);
    expect(courses(arabic.places)).toEqual(courses(english.places));
    const southwell = english.places.find((pick) => pick.words === 'Southwell');
    expect(southwell).toEqual({ words: 'Southwell' });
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
    expect(getQuickPicks([], [], textsIn(en))).toEqual({ horses: [], trainers: [], places: [] });
  });
});
