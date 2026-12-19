import { contentHomeRows } from './content-home-rows';

describe('contentHomeRows', () => {
  it('lists Trainers, Horses, Wins and Stable numbers in the canvas order, with their counts', () => {
    const rows = contentHomeRows({ trainers: 14, horses: 55, wins: 22, stable: 11 });
    expect(rows.map((row) => [row.key, row.count])).toEqual([
      ['trainers', '14'],
      ['horses', '55'],
      ['wins', '22'],
      ['stable', '11'],
    ]);
  });

  it('shows a zero as a zero, never as missing', () => {
    expect(contentHomeRows({ trainers: 0, horses: 0, wins: 0, stable: 11 })[0]?.count).toBe('0');
  });

  it('has no counts until they are known', () => {
    expect(contentHomeRows(undefined).every((row) => row.count === undefined)).toBe(true);
  });
});
