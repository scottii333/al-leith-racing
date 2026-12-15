import type { UpcomingRace } from '@/lib/api/races';

import { raceExtras } from './trainer-race-card';

const race: UpcomingRace = {
  key: 'k',
  trainerId: 'trainer-1',
  trainerName: 'Karl Burke',
  horse: 'Miss Yechance',
  race: 'Prix Example',
  racecourse: 'Newbury',
  date: '2026-11-22',
};
const distance = (metres: string) => `${metres}m`;

describe('raceExtras', () => {
  it('shows only the parts the trainer filled in', () => {
    expect(raceExtras(race, distance, 'en')).toBe('');
    expect(raceExtras({ ...race, time: '14:30' }, distance, 'en')).toBe('14:30');
    expect(
      raceExtras({ ...race, metres: 1600, time: '14:30', raceClass: 'Group 3' }, distance, 'en'),
    ).toBe('1,600m · 14:30 · Group 3');
  });
});
