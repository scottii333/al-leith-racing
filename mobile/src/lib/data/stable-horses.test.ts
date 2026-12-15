import type { Win } from '@/lib/data/wins';

import {
  buildStableHorses,
  getHorse,
  horseKey,
  horsePhoto,
  horseRecord,
  splitName,
  stableHorsesOf,
} from './stable-horses';

const win = (horse: string, grade?: Win['grade'], isoDate = '2026-01-01'): Win => ({
  key: 'vercors',
  horse,
  isoDate,
  country: 'uae',
  grade,
  trainers: [],
  photo: { uri: `${horse}-${isoDate}` },
  thumb: { uri: `${horse}-${isoDate}-thumb` },
});

describe('stable horses', () => {
  it('splits the country code off a name, and keeps a name without one as it is', () => {
    expect(splitName('Vercors (IRE)')).toEqual({ name: 'Vercors', bredIn: 'IRE' });
    expect(splitName('Miss Yechance')).toEqual({ name: 'Miss Yechance' });
    expect(splitName('Odd (XYZ)')).toEqual({ name: 'Odd (XYZ)' });
  });

  it('makes a link-safe key from a name', () => {
    expect(horseKey('Miss Yechance')).toBe('miss-yechance');
    expect(horseKey('N. Au Dessus')).toBe('n-au-dessus');
    expect(horseKey("Ska de l'Aigle")).toBe('ska-de-l-aigle');
  });

  it('keeps accented letters as plain ones, so "Étoile" never clashes with "Toile" (R9)', () => {
    expect(horseKey("Étoile D'Or")).toBe('etoile-d-or');
    expect(horseKey('Zoé')).toBe('zoe');
    expect(horseKey('Éé')).toBe('ee');
  });

  it('lists a horse shared by two trainers once, with both trainers', () => {
    const horses = buildStableHorses(
      { cintra: ['Vercors (IRE)'], olascoaga: ['Vercors (IRE)', 'Lamar (USA)'] } as never,
      [win('Vercors')],
    );
    expect(horses.map((horse) => horse.name)).toEqual(['Vercors', 'Lamar']);
    expect(horses[0]?.trainers).toEqual(['cintra', 'olascoaga']);
    expect(horses[0]?.wins).toHaveLength(1);
    expect(horses[1]?.wins).toHaveLength(0);
  });

  it("gives Karl Burke his four horses from the owner's list", () => {
    expect(stableHorsesOf('burke').map((horse) => horse.name)).toEqual([
      'Ezz Al Leith',
      'Shoumokh Al Leith',
      'Zaeer Al Leith',
      'Miss Yechance',
    ]);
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
    expect(stableHorsesOf('burke', [fromServer])).toEqual([]);
  });

  it('finds a horse only by a real key (keys come from links)', () => {
    expect(getHorse('miss-yechance')?.name).toBe('Miss Yechance');
    expect(getHorse('not-a-horse')).toBeUndefined();
    expect(getHorse(['miss-yechance'])).toBeUndefined();
    expect(getHorse(undefined)).toBeUndefined();
  });

  it("counts Miss Yechance's record from the wins list, with the Prix de l'Abbaye as her best", () => {
    const yechance = getHorse('miss-yechance');
    if (!yechance) throw new Error('Miss Yechance is missing');
    const record = horseRecord(yechance);
    expect(record.wins).toBe(5);
    expect(record.groupWins).toBe(2);
    expect(record.best?.grade).toBe('G1');
  });

  it('has no photo and no best win for a horse without wins', () => {
    const shoumokh = getHorse('shoumokh-al-leith');
    if (!shoumokh) throw new Error('Shoumokh Al Leith is missing');
    expect(horsePhoto(shoumokh)).toBeUndefined();
    expect(horseRecord(shoumokh)).toEqual({ wins: 0, groupWins: 0, best: undefined });
  });

  it('picks the newest of two equal Group wins as the best', () => {
    const [horse] = buildStableHorses({ burke: ['Test'] } as never, [
      win('Test', 'G3', '2026-05-01'),
      win('Test', 'G3', '2026-01-01'),
    ]);
    if (!horse) throw new Error('missing');
    expect(horseRecord(horse).best?.isoDate).toBe('2026-05-01');
  });
});
