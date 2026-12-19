import { checkRace, RACE_LIMITS, type RaceInput, upcomingRacesOf } from './trainer-races';

const own = [
  { id: 'horse-1', key: 'miss-yechance' },
  { id: 'horse-2', key: 'sample-star' },
];
const today = '2026-11-10';
const good: RaceInput = {
  horseKey: 'miss-yechance',
  race: '  Prix Example  ',
  racecourse: 'Newbury',
  date: '2026-11-22',
};

describe('checkRace', () => {
  it("accepts a complete race, trims the words and gives the chosen horse's server id", () => {
    const result = checkRace(good, own, today);
    expect(result).toEqual({
      ok: true,
      race: {
        horseId: 'horse-1',
        race: 'Prix Example',
        racecourse: 'Newbury',
        date: '2026-11-22',
        time: undefined,
        metres: undefined,
        raceClass: undefined,
      },
    });
  });

  it("gives the id of the horse chosen, not another of the trainer's horses", () => {
    const result = checkRace({ ...good, horseKey: 'sample-star' }, own, today);
    expect(result.ok && result.race.horseId).toBe('horse-2');
  });

  it("refuses a horse that is not the trainer's own", () => {
    expect(checkRace({ ...good, horseKey: 'someone-elses' }, own, today)).toEqual({
      ok: false,
      problems: ['horse'],
    });
  });

  it('needs a race name, a racecourse and a date', () => {
    const result = checkRace({ race: ' ', racecourse: '', horseKey: 'miss-yechance' }, own, today);
    expect(result).toEqual({ ok: false, problems: ['race', 'racecourse', 'date'] });
  });

  it('refuses a date in the past, but takes today', () => {
    expect(checkRace({ ...good, date: '2026-11-09' }, own, today)).toEqual({
      ok: false,
      problems: ['past'],
    });
    expect(checkRace({ ...good, date: today }, own, today).ok).toBe(true);
  });

  it('checks the optional time and distance', () => {
    expect(checkRace({ ...good, time: '25:00', metres: '16' }, own, today)).toEqual({
      ok: false,
      problems: ['time', 'metres'],
    });
    const result = checkRace({ ...good, time: '14:30', metres: '1600' }, own, today);
    expect(result.ok && result.race).toMatchObject({ time: '14:30', metres: 1600 });
  });

  it('reads Arabic digits in the distance and refuses a pasted 1e3 or 0x400', () => {
    const arabic = checkRace({ ...good, metres: '١٦٠٠' }, own, today);
    expect(arabic.ok && arabic.race).toMatchObject({ metres: 1600 });
    for (const metres of ['1e3', '0x400', '16.5']) {
      expect(checkRace({ ...good, metres }, own, today)).toMatchObject({ ok: false });
    }
  });

  it('keeps words within their limits', () => {
    const long = 'x'.repeat(RACE_LIMITS.race + 1);
    expect(checkRace({ ...good, race: long }, own, today).ok).toBe(false);
  });
});

describe('upcomingRacesOf', () => {
  const race = (key: string, date: string, time?: string) => ({ key, date, time });

  it('keeps the races from today on, soonest first, a race without a time last on its day', () => {
    const races = [
      race('late', '2026-12-01'),
      race('past', '2026-11-01'),
      race('noTime', '2026-11-20'),
      race('today', today, '19:00'),
      race('early', '2026-11-20', '13:00'),
    ];
    expect(upcomingRacesOf(races, today).map((r) => r.key)).toEqual([
      'today',
      'early',
      'noTime',
      'late',
    ]);
  });

  it('leaves the list it was given as it was', () => {
    const races = [race('late', '2026-12-01'), race('early', '2026-11-20')];
    upcomingRacesOf(races, today);
    expect(races.map((r) => r.key)).toEqual(['late', 'early']);
  });
});
