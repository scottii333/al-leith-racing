import { getMember, getTeam, getTeamIn, TEAM_COUNTRIES } from './team';
import { horsesOf, TEAM_HORSES } from './team-horses';

describe('the team', () => {
  it('has 14 trainers: 7 in the UAE, 6 in France and 1 in the UK', () => {
    expect(getTeam()).toHaveLength(14);
    expect(TEAM_COUNTRIES.map((country) => getTeamIn(country).length)).toEqual([7, 6, 1]);
  });

  it('finds a trainer by key, and nothing for a key that is not on the team (keys come from links)', () => {
    expect(getMember('burke')?.country).toBe('uk');
    expect(getMember('not-a-trainer')).toBeUndefined();
    expect(getMember('__proto__')).toBeUndefined();
  });

  it('gives every trainer a list of horses', () => {
    expect(getTeam().every((member) => TEAM_HORSES[member.key].length > 0)).toBe(true);
  });
});

describe('horsesOf', () => {
  it("marks the Group 1 winner among Karl Burke's horses", () => {
    const winners = horsesOf('burke').filter((horse) => horse.groupOneWinner);
    expect(winners.map((horse) => horse.name)).toEqual(['Miss Yechance']);
  });

  it('marks nothing for a trainer without a Group 1 winner', () => {
    expect(horsesOf('watson').some((horse) => horse.groupOneWinner)).toBe(false);
  });
});
