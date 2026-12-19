import type { HorseWin } from '@/lib/api/horse-wins';

import { winRecordView } from './win-record-view';

const win: HorseWin = {
  id: 'w1',
  horseId: 'h1',
  raceName: 'Test race',
  racecourse: 'Meydan',
  country: 'AE',
  raceDate: '2026-12-18',
};

describe('winRecordView', () => {
  it('shows nothing for the first moments of a wait, then the shimmer', () => {
    expect(winRecordView({ wins: undefined, slow: false, failed: false })).toMatchObject({
      state: 'quiet',
      empty: false,
    });
    expect(winRecordView({ wins: undefined, slow: true, failed: false }).state).toBe('shimmer');
  });

  it('says there is a problem only when nothing could load', () => {
    expect(winRecordView({ wins: undefined, slow: false, failed: true })).toMatchObject({
      state: 'problem',
      empty: false,
      wins: [],
    });
  });

  it('is empty only once the list loaded with no win in it', () => {
    expect(winRecordView({ wins: [], slow: false, failed: false })).toMatchObject({
      state: 'ready',
      empty: true,
    });
  });

  it('shows the rows, and marks them as a saved copy when the last try failed', () => {
    const view = winRecordView({ wins: [win], slow: false, failed: true });
    expect(view).toMatchObject({ state: 'ready', empty: false, stale: true });
    expect(view.wins).toEqual([win]);
    expect(winRecordView({ wins: [win], slow: false, failed: false }).stale).toBe(false);
  });
});
