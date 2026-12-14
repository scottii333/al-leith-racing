import { getStatFigures, OWNER_RESULTS, STABLE_STATS } from './stable-stats';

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

describe('OWNER_RESULTS', () => {
  it("adds the 2026/27 season on Emirates Racing to the owner's October 2026 figures", () => {
    expect(OWNER_RESULTS.uae).toEqual({
      wins: 11 + 5,
      runs: 53 + 29,
      placings: 11 + 8,
      prizeMoneyAed: 1_554_510 + 725_960,
    });
  });

  it('counts the same UAE wins as the headline number', () => {
    expect(
      OWNER_RESULTS.uae.wins + OWNER_RESULTS.europe.franceWins + OWNER_RESULTS.europe.ukWins,
    ).toBe(STABLE_STATS.wins);
  });
});
