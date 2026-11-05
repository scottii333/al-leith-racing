import { getHighlightWins, getLatestWins, gradeRank, newestFirst, type Win } from './wins';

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
    expect(latest[0]?.key).toBe('spareo');
  });

  it('leaves out wins that are named, so none shows twice', () => {
    const latest = getLatestWins(3).map((item) => item.key);
    const highlights = getHighlightWins(3, latest).map((item) => item.key);
    expect(highlights.some((key) => latest.includes(key))).toBe(false);
    expect(highlights).toHaveLength(3);
  });

  it('puts the bigger races first among the highlights', () => {
    const ranks = getHighlightWins(3).map((item) => gradeRank(item));
    expect(ranks).toEqual([...ranks].sort((a, b) => b - a));
  });
});
