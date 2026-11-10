import {
  addTrainerRace,
  checkRace,
  getTrainerRaces,
  RACE_LIMITS,
  type RaceInput,
  resetTrainerRaces,
  type TrainerRace,
  upcomingRacesOf,
} from './trainer-races';

const own = [{ key: 'miss-yechance', name: 'Miss Yechance' }];
const today = '2026-11-10';
const good: RaceInput = {
  horseKey: 'miss-yechance',
  race: '  Prix Example  ',
  racecourse: 'Newbury',
  date: '2026-11-22',
};

describe('checkRace', () => {
  it('accepts a complete race and trims the words', () => {
    const result = checkRace(good, own, today);
    expect(result).toEqual({
      ok: true,
      race: {
        horseKey: 'miss-yechance',
        horse: 'Miss Yechance',
        race: 'Prix Example',
        racecourse: 'Newbury',
        date: '2026-11-22',
        time: undefined,
        metres: undefined,
        raceClass: undefined,
      },
    });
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

  it('keeps words within their limits', () => {
    const long = 'x'.repeat(RACE_LIMITS.race + 1);
    expect(checkRace({ ...good, race: long }, own, today).ok).toBe(false);
  });
});

describe('upcomingRacesOf', () => {
  const race = (key: string, trainer: 'burke' | 'watson', date: string, time?: string) =>
    ({
      key,
      trainer,
      horseKey: 'h',
      horse: 'H',
      race: 'R',
      racecourse: 'C',
      date,
      time,
    }) as TrainerRace;

  it("shows only that trainer's races from today on, soonest first", () => {
    const races = [
      race('late', 'burke', '2026-12-01'),
      race('past', 'burke', '2026-11-01'),
      race('other', 'watson', '2026-11-20'),
      race('noTime', 'burke', '2026-11-20'),
      race('early', 'burke', '2026-11-20', '13:00'),
    ];
    expect(upcomingRacesOf(races, 'burke', today).map((r) => r.key)).toEqual([
      'early',
      'noTime',
      'late',
    ]);
  });
});

describe('addTrainerRace', () => {
  beforeEach(resetTrainerRaces);

  it('gives every race its own key', () => {
    const result = checkRace(good, own, today);
    if (!result.ok) throw new Error('expected a good race');
    addTrainerRace('burke', result.race);
    addTrainerRace('burke', result.race);
    const keys = getTrainerRaces().map((race) => race.key);
    expect(keys).toHaveLength(2);
    expect(new Set(keys).size).toBe(2);
    expect(getTrainerRaces()[0]).toMatchObject({ trainer: 'burke', horse: 'Miss Yechance' });
  });
});
