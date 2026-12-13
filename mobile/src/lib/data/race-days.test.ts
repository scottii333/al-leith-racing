import { getUpcomingRaceDays, msUntilNextDay, todayIso } from './race-days';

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
    expect(todayIso(new Date(Date.UTC(2026, 0, 5, 10)))).toBe('2026-01-05');
  });

  it('follows the UAE calendar, like our server, wherever the phone is', () => {
    // 21:00 in London on 13 December is already 01:00 on 14 December in Dubai.
    expect(todayIso(new Date(Date.UTC(2026, 11, 13, 21)))).toBe('2026-12-14');
    expect(todayIso(new Date(Date.UTC(2026, 11, 13, 19, 59)))).toBe('2026-12-13');
  });
});

describe('msUntilNextDay', () => {
  it('counts to the next UAE midnight', () => {
    // 23:00 in Dubai is 19:00 UTC: one hour to go.
    expect(msUntilNextDay(new Date(Date.UTC(2026, 11, 13, 19)))).toBe(60 * 60 * 1000);
  });
});
