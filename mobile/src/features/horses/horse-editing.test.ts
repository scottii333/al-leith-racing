import type { StableHorse } from '@/lib/data/stable-horses';

import { checkHorseForm, type HorseEditing, horseChanged, startOfHorse } from './horse-editing';

const horse: StableHorse = {
  id: 'h1',
  key: 'sample-star',
  name: 'Sample Star',
  bredIn: 'GB',
  trainers: [],
  details: { sex: 'colt', foaled: 2023 },
  wins: [],
};

describe('startOfHorse', () => {
  it('fills every box from the horse', () => {
    expect(startOfHorse(horse)).toEqual({
      name: 'Sample Star',
      bredIn: 'GB',
      sex: 'colt',
      foaled: '2023',
    });
  });

  it('leaves the year empty when the horse has none', () => {
    expect(startOfHorse({ ...horse, details: {} })).toMatchObject({ foaled: '', sex: undefined });
  });
});

describe('horseChanged', () => {
  const start = startOfHorse(horse);

  it('is false while nothing differs, even with extra spaces in the name', () => {
    expect(horseChanged(start, start)).toBe(false);
    expect(horseChanged({ ...start, name: ' Sample   Star ' }, start)).toBe(false);
    expect(horseChanged({ ...start, foaled: undefined }, { ...start, foaled: '' })).toBe(false);
  });

  it.each([
    ['the name', { name: 'Sample Stars' }],
    ['the capitals of the name', { name: 'sample star' }],
    ['the country', { bredIn: 'FR' as const }],
    ['the sex', { sex: 'filly' as const }],
    ['a cleared sex', { sex: undefined }],
    ['the year', { foaled: '2022' }],
  ])('is true when %s differs', (_what, change) => {
    expect(horseChanged({ ...start, ...change }, start)).toBe(true);
  });
});

describe('checkHorseForm', () => {
  const editing: HorseEditing = {
    id: 'h1',
    start: startOfHorse(horse),
    hasWins: false,
    onSaved: () => undefined,
  };
  const stable = [{ key: 'sample-star' }, { key: 'other-star' }];

  it('checks Add against every horse of the trainer', () => {
    expect(checkHorseForm({ name: 'Sample Star' }, stable, 2026)).toEqual({
      ok: false,
      problems: ['duplicate'],
    });
  });

  it('lets the horse being edited keep its own name, but not take another horse name', () => {
    expect(checkHorseForm(startOfHorse(horse), stable, 2026, editing).ok).toBe(true);
    expect(checkHorseForm({ name: 'Other Star' }, stable, 2026, editing)).toEqual({
      ok: false,
      problems: ['duplicate'],
    });
  });

  it('refuses a new name for a horse with wins, but takes its other boxes', () => {
    const withWins = { ...editing, hasWins: true };
    expect(checkHorseForm({ name: 'New Star' }, stable, 2026, withWins)).toEqual({
      ok: false,
      problems: ['wins'],
    });
    expect(
      checkHorseForm({ ...startOfHorse(horse), sex: 'filly' }, stable, 2026, withWins).ok,
    ).toBe(true);
  });
});
