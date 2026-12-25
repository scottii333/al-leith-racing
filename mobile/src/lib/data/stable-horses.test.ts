import {
  type HorseWin,
  nameKey,
  horsePhoto,
  horseRecord,
  splitName,
  type StableHorse,
  stableHorsesOf,
} from './stable-horses';

const win = (grade?: HorseWin['grade'], isoDate = '2026-01-01'): HorseWin => ({
  key: `race-${isoDate}`,
  isoDate,
  grade,
  race: 'A race',
  photo: { uri: `photo-${isoDate}` },
});

const horse = (wins: HorseWin[], trainers: string[] = ['karl-burke']): StableHorse => ({
  key: 'test',
  name: 'Test',
  trainers,
  details: {},
  wins,
});

describe('stable horses', () => {
  it('splits the country code off a name, and keeps a name without one as it is', () => {
    expect(splitName('Vercors (IRE)')).toEqual({ name: 'Vercors', bredIn: 'IRE' });
    expect(splitName('Miss Yechance')).toEqual({ name: 'Miss Yechance' });
    expect(splitName('Odd (XYZ)')).toEqual({ name: 'Odd (XYZ)' });
  });

  it('writes a name without capitals, spaces and marks, to compare it with another', () => {
    expect(nameKey('Miss Yechance')).toBe('miss-yechance');
    expect(nameKey('N. Au Dessus')).toBe('n-au-dessus');
    expect(nameKey("Ska de l'Aigle")).toBe('ska-de-l-aigle');
  });

  it('keeps accented letters as plain ones, so "Étoile" never clashes with "Toile" (R9)', () => {
    expect(nameKey("Étoile D'Or")).toBe('etoile-d-or');
    expect(nameKey('Zoé')).toBe('zoe');
    expect(nameKey('Éé')).toBe('ee');
  });

  it('finds a horse from our server by the account that trains it, never by a Team page key', () => {
    const fromServer = {
      key: 'sample-star',
      name: 'Sample Star',
      trainers: [],
      accounts: [{ id: 'account-1', name: 'Karl Burke' }],
      details: {},
      wins: [],
    };
    expect(stableHorsesOf('account-1', [fromServer])).toEqual([fromServer]);
    expect(stableHorsesOf('account-2', [fromServer])).toEqual([]);
    expect(stableHorsesOf('karl-burke', [fromServer])).toEqual([]);
  });

  it('finds the horses of a Team page trainer by the trainer’s address', () => {
    const mine = horse([], ['karl-burke', 'doug-watson']);
    expect(stableHorsesOf('karl-burke', [mine, horse([], ['doug-watson'])])).toEqual([mine]);
  });

  it('has no photo and no best win for a horse without wins', () => {
    expect(horsePhoto(horse([]))).toBeUndefined();
    expect(horseRecord(horse([]))).toEqual({ wins: 0, groupWins: 0, best: undefined });
  });

  it('counts the wins and the Group wins, with the biggest Group level as the best', () => {
    const record = horseRecord(horse([win('G3'), win('G1', '2026-03-01'), win()]));
    expect(record.wins).toBe(3);
    expect(record.groupWins).toBe(2);
    expect(record.best?.grade).toBe('G1');
  });

  it('shows the newest win photo when the trainer set none', () => {
    expect(horsePhoto(horse([win(undefined, '2026-05-01'), win()]))).toEqual({
      uri: 'photo-2026-05-01',
    });
  });

  it('takes the photo of an older win while the newest one has none yet', () => {
    const bare: HorseWin = { ...win(undefined, '2026-12-17'), photo: undefined };
    expect(horsePhoto(horse([bare, win(undefined, '2026-11-27')]))).toEqual({
      uri: 'photo-2026-11-27',
    });
    expect(horsePhoto(horse([bare]))).toBeUndefined();
  });

  it('picks the newest of two equal Group wins as the best', () => {
    const record = horseRecord(horse([win('G3', '2026-05-01'), win('G3', '2026-01-01')]));
    expect(record.best?.isoDate).toBe('2026-05-01');
  });
});
