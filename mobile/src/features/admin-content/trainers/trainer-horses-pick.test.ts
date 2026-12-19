import type { PickableHorse } from '@/lib/api/admin-content-trainers-horses';

import {
  horseLabel,
  matchHorses,
  MAX_TRAINER_HORSES,
  pickerOrder,
  toggleHorse,
} from './trainer-horses-pick';

const HORSES: PickableHorse[] = [
  { id: 'h1', name: 'Al Aseel', bredIn: 'USA' },
  { id: 'h2', name: 'Al Laith', bredIn: 'AE' },
  { id: 'h3', name: 'Miss Yechance', bredIn: undefined },
  { id: 'h4', name: 'Zaeer Al Leith', bredIn: 'FR' },
];

describe('pickerOrder', () => {
  it("puts the trainer's horses first in their order, then the rest as sent", () => {
    expect(pickerOrder(HORSES, ['h4', 'h2']).map((horse) => horse.id)).toEqual([
      'h4',
      'h2',
      'h1',
      'h3',
    ]);
  });

  it('skips a chosen horse that is not shown any more', () => {
    expect(pickerOrder(HORSES, ['gone', 'h3']).map((horse) => horse.id)).toEqual([
      'h3',
      'h1',
      'h2',
      'h4',
    ]);
  });
});

describe('horseLabel and matchHorses', () => {
  it('writes the country bred in after the name, when there is one', () => {
    expect(horseLabel(HORSES[0]!)).toBe('Al Aseel (USA)');
    expect(horseLabel(HORSES[2]!)).toBe('Miss Yechance');
  });

  it('finds by name', () => {
    expect(matchHorses(HORSES, 'al lei').map((horse) => horse.id)).toEqual(['h4']);
    expect(matchHorses(HORSES, 'LAITH').map((horse) => horse.id)).toEqual(['h2']);
    expect(matchHorses(HORSES, 'laith').map((horse) => horse.id)).toEqual(['h2']);
    expect(matchHorses(HORSES, '')).toHaveLength(4);
  });
});

describe('toggleHorse', () => {
  it('adds a new horse last and takes a ticked one out', () => {
    expect(toggleHorse(['h1'], 'h2')).toEqual(['h1', 'h2']);
    expect(toggleHorse(['h1', 'h2'], 'h1')).toEqual(['h2']);
  });

  it('takes no more once the trainer has the most, but still lets one go', () => {
    const full = Array.from({ length: MAX_TRAINER_HORSES }, (_, index) => `h${index}`);
    expect(toggleHorse(full, 'extra')).toEqual(full);
    expect(toggleHorse(full, 'h0')).toHaveLength(MAX_TRAINER_HORSES - 1);
  });
});
