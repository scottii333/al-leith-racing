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
      breed: undefined,
      colour: '',
      sire: '',
      dam: '',
    });
  });

  it('fills the breed, colour, sire and dam the horse has', () => {
    const detailed = {
      ...horse,
      details: { ...horse.details, breed: 'Arabian', colour: 'Grey', sire: 'Dubawi', dam: 'Kind' },
    };
    expect(startOfHorse(detailed)).toMatchObject({
      breed: 'Arabian',
      colour: 'Grey',
      sire: 'Dubawi',
      dam: 'Kind',
    });
  });

  it('leaves the breed empty when it is not one of the four', () => {
    const odd = { ...horse, details: { breed: 'Pony' } };
    expect(startOfHorse(odd).breed).toBeUndefined();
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

  it('is false for a colour, sire or dam that only gained or lost spaces or was left unset', () => {
    expect(horseChanged({ ...start, colour: '  ', sire: undefined, dam: ' ' }, start)).toBe(false);
    const named = { ...start, colour: 'Dark bay' };
    expect(horseChanged({ ...named, colour: ' Dark   bay ' }, named)).toBe(false);
  });

  it('is true when a filled-in breed is cleared', () => {
    const arabian = { ...start, breed: 'Arabian' as const };
    expect(horseChanged({ ...arabian, breed: undefined }, arabian)).toBe(true);
  });

  it.each([
    ['the name', { name: 'Sample Stars' }],
    ['the capitals of the name', { name: 'sample star' }],
    ['the country', { bredIn: 'FR' as const }],
    ['the sex', { sex: 'filly' as const }],
    ['a cleared sex', { sex: undefined }],
    ['the year', { foaled: '2022' }],
    ['the breed', { breed: 'Arabian' as const }],
    ['the colour', { colour: 'Bay' }],
    ['the sire', { sire: 'Dubawi' }],
    ['the dam', { dam: 'Kind' }],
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

  it('sends a cleared breed and colour as nothing, so our server clears them', () => {
    const filled = { ...startOfHorse(horse), breed: 'Arabian' as const, colour: 'Grey' };
    const result = checkHorseForm({ ...filled, breed: undefined, colour: ' ' }, stable, 2026, {
      ...editing,
      start: filled,
    });
    expect(result).toMatchObject({ ok: true, horse: { breed: undefined, colour: undefined } });
  });
});
