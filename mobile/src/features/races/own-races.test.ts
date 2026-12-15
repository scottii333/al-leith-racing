import type { UpcomingRace } from '@/lib/api/races';

import { ownRacesView } from './own-races';

const today = '2026-12-15';

const race = (key: string, date: string, time?: string): UpcomingRace => ({
  key,
  trainerId: 'trainer-1',
  trainerName: 'Karl Burke',
  horse: 'Sample Star',
  race: 'Sample race',
  racecourse: 'Meydan',
  date,
  time,
});

describe('ownRacesView', () => {
  it('shows nothing at all for the first 0.3 seconds of the first wait', () => {
    expect(ownRacesView({ races: undefined, slow: false, failed: false }, today)).toEqual({
      state: 'quiet',
      races: [],
      empty: false,
      stale: false,
    });
  });

  it('shows the shimmer, never "No races yet", while the first answer is slow', () => {
    const view = ownRacesView({ races: undefined, slow: true, failed: false }, today);
    expect(view.state).toBe('shimmer');
    expect(view.empty).toBe(false);
  });

  it('shows the problem with Try again, never "No races yet", when nothing could load', () => {
    const view = ownRacesView({ races: undefined, slow: false, failed: true }, today);
    expect(view.state).toBe('problem');
    expect(view.empty).toBe(false);
  });

  it('says "No races yet" only once our server answered with no race', () => {
    expect(ownRacesView({ races: [], slow: false, failed: false }, today)).toMatchObject({
      state: 'ready',
      empty: true,
    });
  });

  it('counts a list whose races have all passed as empty, so Add moves into the note', () => {
    const view = ownRacesView(
      { races: [race('yesterday', '2026-12-14')], slow: false, failed: false },
      today,
    );
    expect(view).toMatchObject({ state: 'ready', empty: true, races: [] });
  });

  it('shows the races from today on, soonest first', () => {
    const races = [
      race('late', '2027-01-08'),
      race('yesterday', '2026-12-14'),
      race('today', today, '19:30'),
    ];
    const view = ownRacesView({ races, slow: false, failed: false }, today);
    expect(view.races.map((shown) => shown.key)).toEqual(['today', 'late']);
    expect(view.empty).toBe(false);
  });

  it('keeps the saved races with a note when a refresh fails', () => {
    const races = [race('late', '2027-01-08')];
    const view = ownRacesView({ races, slow: false, failed: true }, today);
    expect(view).toMatchObject({ state: 'ready', stale: true });
    expect(view.races).toHaveLength(1);
  });
});
