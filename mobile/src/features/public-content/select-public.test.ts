import { buildPublicViews } from '@/features/public-content/public-views';
import {
  featuredMember,
  findMember,
  findWin,
  latestPhotoWin,
  latestUaeWins,
  membersIn,
  stableTiles,
  TEAM_COUNTRIES,
} from '@/features/public-content/select-public';
import { filterChips, groupBySeason } from '@/lib/data/wins-filter';
import { SNAPSHOT } from '@/lib/content/snapshot';

const { team, wins } = buildPublicViews(SNAPSHOT, 'en');

describe('the team', () => {
  it('has 14 trainers: 7 in the UAE, 6 in France and 1 in the UK', () => {
    expect(TEAM_COUNTRIES.map((country) => membersIn(team, country).length)).toEqual([7, 6, 1]);
  });

  it('finds a trainer by address or by the older key, and nothing for anything else', () => {
    expect(findMember(team, 'karl-burke')?.country).toBe('uk');
    expect(findMember(team, 'burke')?.key).toBe('karl-burke');
    expect(findMember(team, 'not-a-trainer')).toBeUndefined();
    expect(findMember(team, '__proto__')).toBeUndefined();
    expect(findMember(team, undefined)).toBeUndefined();
  });

  it('features the trainer of the newest Group 1 win', () => {
    expect(featuredMember(team, wins)?.name).toBe('Karl Burke');
    expect(featuredMember(team, [])).toBeUndefined();
  });
});

describe('the wins', () => {
  it('finds a win by address or by the older key, and nothing for anything else', () => {
    expect(findWin(wins, 'majd')?.horse).toBe('Majd Al Leith');
    expect(findWin(wins, 'majd-al-leith-azizi-riviera-2026')?.horse).toBe('Majd Al Leith');
    expect(findWin(wins, '__proto__')).toBeUndefined();
    expect(findWin(wins, 'nothing')).toBeUndefined();
  });

  it('gives a screen built on a picture the newest win that has one', () => {
    const [first, second] = wins;
    const bare = { ...first!, photo: undefined, newsPhoto: undefined };
    expect(latestPhotoWin([bare, second!])).toBe(second);
    expect(latestPhotoWin([bare])).toBe(bare);
    expect(latestPhotoWin([])).toBeUndefined();
  });

  it('takes the latest wins in the UAE, skipping the ones already shown', () => {
    const uae = latestUaeWins(wins, 100);
    expect(uae.every((win) => win.country === 'uae')).toBe(true);
    expect(latestUaeWins(wins, 3)).toEqual(uae.slice(0, 3));
    expect(latestUaeWins(wins, 5, 3)).toEqual(uae.slice(3, 8));
  });
});

describe('the wins page lists', () => {
  it('count every chip from the list, so the numbers always match', () => {
    const counts = Object.fromEntries(filterChips(wins).map((chip) => [chip.filter, chip.count]));
    expect(counts).toEqual({ all: 22, group: 4, uae: 12, uk: 5, france: 4, morocco: 1 });
  });

  it('split the wins into seasons, newest year first', () => {
    expect(groupBySeason(wins).map((season) => season.year)).toEqual(['2026', '2025']);
  });
});

describe('the numbers of Home', () => {
  it('shows the horse total with a plus because it is an "at least" figure', () => {
    expect(stableTiles(SNAPSHOT.stableFacts)).toEqual({
      wins: '30',
      small: [
        { key: 'horses', value: '103+' },
        { key: 'stables', value: '14' },
      ],
    });
  });
});
