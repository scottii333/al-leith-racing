import { raceChoice } from './race-choice';

const race = { key: 'r1' };

describe('raceChoice', () => {
  it('shows the race once our server has sent it', () => {
    expect(raceChoice(race, false, false)).toBe('race');
  });

  it("shows 'not found' for null: a removed race or another trainer's (R3)", () => {
    expect(raceChoice(null, false, false)).toBe('not-found');
  });

  it('waits quietly, then shimmers, and says so when nothing could load', () => {
    expect(raceChoice(undefined, false, false)).toBe('quiet');
    expect(raceChoice(undefined, true, false)).toBe('shimmer');
    expect(raceChoice(undefined, false, true)).toBe('problem');
  });

  it('keeps showing a saved race when a later try fails', () => {
    expect(raceChoice(race, false, true)).toBe('race');
  });
});
