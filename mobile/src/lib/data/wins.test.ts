import {
  getAllWins,
  getLatestUaeWins,
  getLatestWins,
  getWin,
  gradeRank,
  newestFirst,
  type Win,
} from './wins';

const win = (key: string, isoDate: string, grade?: Win['grade']): Win =>
  ({ key, horse: key, isoDate, grade, photo: 0 }) as unknown as Win;

describe('newestFirst', () => {
  it('puts the newest win first', () => {
    const sorted = newestFirst([
      win('a', '2026-01-01'),
      win('b', '2026-05-01'),
      win('c', '2026-03-01'),
    ]);
    expect(sorted.map((item) => item.key)).toEqual(['b', 'c', 'a']);
  });

  it('puts the one added later first when two share a date', () => {
    const sorted = newestFirst([win('first', '2026-09-19'), win('second', '2026-09-19')]);
    expect(sorted.map((item) => item.key)).toEqual(['second', 'first']);
  });
});

describe('gradeRank', () => {
  it('ranks a Group 1 above a Group 3 above no Group race', () => {
    expect(gradeRank(win('a', '2026-01-01', 'G1'))).toBeGreaterThan(
      gradeRank(win('b', '2026-01-01', 'G3')),
    );
    expect(gradeRank(win('b', '2026-01-01', 'G3'))).toBeGreaterThan(
      gradeRank(win('c', '2026-01-01')),
    );
  });
});

describe('the wins on Home', () => {
  it('gives as many latest wins as asked for, newest first', () => {
    const latest = getLatestWins(3);
    expect(latest).toHaveLength(3);
    expect(latest[0]?.key).toBe('alLaith2026');
  });

  it('can skip the newest wins, so a win is not shown twice on Home', () => {
    const shownFirst = getLatestWins(3).map((win) => win.key);
    const next = getLatestWins(4, 3).map((win) => win.key);
    expect(next).toHaveLength(4);
    expect(next.some((key) => shownFirst.includes(key))).toBe(false);
  });
});

describe('the UAE wins on Home and the Wins feature', () => {
  it('gives only wins in the UAE, newest first', () => {
    const latest = getLatestUaeWins(8);
    expect(latest.every((win) => win.country === 'uae')).toBe(true);
    expect(latest.map((win) => win.key).slice(0, 3)).toEqual(['alLaith2026', 'shadow', 'warrior']);
  });

  it('leaves out the Group wins abroad', () => {
    const keys = getLatestUaeWins(50).map((win) => win.key);
    expect(keys).not.toContain('yechance');
    expect(keys).not.toContain('spareo');
    expect(keys).not.toContain('buraak');
  });

  it('can skip the ones already shown in the big cards', () => {
    const next = getLatestUaeWins(5, 3).map((win) => win.key);
    expect(next[0]).toBe('mossoul');
    expect(next).not.toContain('alLaith2026');
  });
});

describe('the full list', () => {
  it('holds the 22 wins confirmed in race records, each with a country and a photo', () => {
    const all = getAllWins();
    expect(all).toHaveLength(22);
    expect(all.every((win) => win.country && win.photo)).toBe(true);
  });

  it('has one Group 1 win and three Group 3 wins', () => {
    const grades = getAllWins().map((win) => win.grade);
    expect(grades.filter((grade) => grade === 'G1')).toHaveLength(1);
    expect(grades.filter((grade) => grade === 'G3')).toHaveLength(3);
  });
});

describe('getWin (keys come from links, so they are untrusted)', () => {
  it('finds a win by its key', () => {
    expect(getWin('yechance')?.horse).toBe('Miss Yechance');
  });

  it('finds nothing for an unknown key, a list of keys or no key', () => {
    expect(getWin('not-a-win')).toBeUndefined();
    expect(getWin(['spareo'])).toBeUndefined();
    expect(getWin(undefined)).toBeUndefined();
    expect(getWin('__proto__')).toBeUndefined();
  });
});
