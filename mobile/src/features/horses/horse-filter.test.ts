import type { StableHorse } from '@/lib/data/stable-horses';

import { filterHorses, sortHorses, trainersOfHorses } from './horse-filter';

const burke = { id: 't-burke', name: 'Karl Burke' };
const cintra = { id: 't-cintra', name: 'Antonio Cintra' };
const olascoaga = { id: 't-olascoaga', name: 'Julio Olascoaga' };

// Our server's ids grow with time, so a larger id is a newer horse.
const horse = (id: string, name: string, accounts: StableHorse['accounts']): StableHorse => ({
  id,
  key: name.toLowerCase(),
  name,
  trainers: [],
  accounts,
  details: {},
  wins: [],
});
const vercors = horse('01a1', 'Vercors', [cintra, olascoaga]);
const ezz = horse('01a2', 'Ezz Al Leith', [burke]);
const lamar = horse('01a3', 'Lamar', [cintra]);
const horses = [vercors, ezz, lamar];

describe('the owner Horses filter', () => {
  it('keeps every horse with nothing chosen, or the chosen trainers only', () => {
    expect(filterHorses(horses, [], '')).toEqual(horses);
    expect(filterHorses(horses, [olascoaga.id], '')).toEqual([vercors]);
    expect(filterHorses(horses, [burke.id, cintra.id], '')).toEqual(horses);
  });

  it("searches the horse's name and its trainers' names", () => {
    expect(filterHorses(horses, [], 'lamar')).toEqual([lamar]);
    expect(filterHorses(horses, [], 'burke')).toEqual([ezz]);
  });

  it('lists the trainers of the horses once each, A to Z', () => {
    expect(trainersOfHorses(horses)).toEqual(
      [cintra, olascoaga, burke].sort((a, b) => a.name.localeCompare(b.name)),
    );
    expect(trainersOfHorses([])).toEqual([]);
  });

  it("carries each trainer's own photo link to the sheet", () => {
    const withPhoto = {
      ...vercors,
      accounts: [{ ...olascoaga, photoUrl: 'https://cdn.example.com/p.jpg' }],
    };
    expect(trainersOfHorses([withPhoto])).toEqual([
      { id: olascoaga.id, name: olascoaga.name, photoUrl: 'https://cdn.example.com/p.jpg' },
    ]);
  });
});

describe('sorting horses', () => {
  it('sorts by name both ways, by trainer, and newest first', () => {
    const order = (sort: Parameters<typeof sortHorses>[1]) =>
      sortHorses(horses, sort, 'en').map((item) => item.name);
    expect(order('az')).toEqual(['Ezz Al Leith', 'Lamar', 'Vercors']);
    expect(order('za')).toEqual(['Vercors', 'Lamar', 'Ezz Al Leith']);
    expect(order('trainer')).toEqual(['Lamar', 'Vercors', 'Ezz Al Leith']);
    expect(order('recent')).toEqual(['Lamar', 'Ezz Al Leith', 'Vercors']);
  });

  it('does not change the list it was given', () => {
    sortHorses(horses, 'az', 'en');
    expect(horses).toEqual([vercors, ezz, lamar]);
  });
});
