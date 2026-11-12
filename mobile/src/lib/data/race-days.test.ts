import { getUpcomingRaceDays, todayIso } from './race-days';

describe('getUpcomingRaceDays', () => {
  it('keeps today and later, soonest first', () => {
    const days = getUpcomingRaceDays('2026-11-07');
    expect(days[0]?.date).toBe('2026-11-12');
    expect(days.map((day) => day.date)).toEqual([...days.map((day) => day.date)].sort());
  });

  it('leaves out days that have passed, but keeps a race day that is today', () => {
    expect(getUpcomingRaceDays('2026-11-13')[0]?.date).toBe('2026-11-20');
    expect(getUpcomingRaceDays('2026-11-12')[0]?.date).toBe('2026-11-12');
  });

  it('gives nothing once the season list is over', () => {
    expect(getUpcomingRaceDays('2027-01-01')).toEqual([]);
  });
});

describe('todayIso', () => {
  it('writes the date as YYYY-MM-DD with leading zeros', () => {
    expect(todayIso(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
