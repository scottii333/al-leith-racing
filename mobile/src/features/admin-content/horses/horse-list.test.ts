import type { ContentHorse } from '@/lib/api/admin-content-horses';

import { filterHorses, horseLine, trainersLine, trainersValue } from './horse-list';

const horse = (name: string, hidden = false): ContentHorse => ({
  id: name,
  name,
  hidden,
  version: 1,
});
const HORSES = [horse('Al Aseel'), horse('Al Leith Spirit', true), horse('Vercors')];

describe('filterHorses', () => {
  it('keeps every horse for All, in the order given', () => {
    expect(filterHorses(HORSES, 'all', '').map((h) => h.name)).toEqual([
      'Al Aseel',
      'Al Leith Spirit',
      'Vercors',
    ]);
  });

  it('splits shown and hidden', () => {
    expect(filterHorses(HORSES, 'shown', '').map((h) => h.name)).toEqual(['Al Aseel', 'Vercors']);
    expect(filterHorses(HORSES, 'hidden', '').map((h) => h.name)).toEqual(['Al Leith Spirit']);
  });

  it('searches the name, ignoring capitals and accents', () => {
    expect(filterHorses(HORSES, 'all', 'ver').map((h) => h.name)).toEqual(['Vercors']);
    expect(filterHorses(HORSES, 'all', 'AL leith').map((h) => h.name)).toEqual(['Al Leith Spirit']);
    expect(filterHorses(HORSES, 'all', 'zed')).toEqual([]);
  });

  it('combines the chip and the search', () => {
    expect(filterHorses(HORSES, 'shown', 'spirit')).toEqual([]);
  });
});

describe('the trainer words', () => {
  const many = (count: number) => `${count} trainers`;

  it('says nothing, one name or how many', () => {
    expect(trainersLine([], many)).toBeUndefined();
    expect(trainersLine(['Doug Watson'], many)).toBe('Doug Watson');
    expect(trainersLine(['A B', 'C D'], many)).toBe('2 trainers');
  });

  it('ends the editor row with the first name and how many more', () => {
    expect(trainersValue([], 'None')).toBe('None');
    expect(trainersValue(['Antonio Cintra'], 'None')).toBe('Antonio Cintra');
    expect(trainersValue(['Antonio Cintra', 'Doug Watson'], 'None')).toBe('Antonio Cintra +1');
  });
});

describe('horseLine', () => {
  it('joins what is known with a dot and leaves out the rest', () => {
    expect(horseLine(['USA', 'Doug Watson'])).toBe('USA · Doug Watson');
    expect(horseLine([undefined, '2 trainers'])).toBe('2 trainers');
    expect(horseLine([undefined, undefined])).toBeUndefined();
  });
});
