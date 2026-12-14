import { getStatFigures, STABLE_STATS } from './stable-stats';

describe('getStatFigures', () => {
  it('shows the horse total with a plus because it is an "at least" figure', () => {
    expect(getStatFigures()[0]).toEqual({ key: 'horses', value: '103+' });
  });

  it('gives every figure once, in the website order', () => {
    expect(getStatFigures().map((figure) => figure.key)).toEqual([
      'horses',
      'stables',
      'countries',
      'wins',
    ]);
  });

  it('adds the wins of the UAE, France and the UK', () => {
    expect(STABLE_STATS.wins).toBe(16 + 8 + 5);
  });
});
