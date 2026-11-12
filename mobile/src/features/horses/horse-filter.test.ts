import type { StableHorse } from '@/lib/data/stable-horses';
import type { TeamKey } from '@/lib/data/team';

import { filterHorses, sortHorses } from './horse-filter';

const horse = (name: string, trainers: TeamKey[]): StableHorse => ({
  key: name.toLowerCase(),
  name,
  trainers,
  details: {},
  wins: [],
});
const vercors = horse('Vercors', ['cintra', 'olascoaga']);
const ezz = horse('Ezz Al Leith', ['burke']);
const lamar = horse('Lamar', ['cintra']);
const horses = [vercors, ezz, lamar];
const names: Record<string, string> = {
  burke: 'Karl Burke',
  cintra: 'Antonio Cintra',
  olascoaga: 'Julio Olascoaga',
};
const trainerName = (key: TeamKey) => names[key] ?? key;

describe('the owner Horses filter', () => {
  it('keeps every horse with nothing chosen, or the chosen trainers only', () => {
    expect(filterHorses(horses, [], '', trainerName)).toEqual(horses);
    expect(filterHorses(horses, ['olascoaga'], '', trainerName)).toEqual([vercors]);
    expect(filterHorses(horses, ['burke', 'cintra'], '', trainerName)).toEqual(horses);
  });

  it("searches the horse's name and its trainers' names", () => {
    expect(filterHorses(horses, [], 'lamar', trainerName)).toEqual([lamar]);
    expect(filterHorses(horses, [], 'burke', trainerName)).toEqual([ezz]);
  });
});

describe('sorting horses', () => {
  it('sorts by name both ways, by trainer, and newest first', () => {
    const order = (sort: Parameters<typeof sortHorses>[1]) =>
      sortHorses(horses, sort, trainerName, 'en').map((item) => item.name);
    expect(order('az')).toEqual(['Ezz Al Leith', 'Lamar', 'Vercors']);
    expect(order('za')).toEqual(['Vercors', 'Lamar', 'Ezz Al Leith']);
    expect(order('trainer')).toEqual(['Lamar', 'Vercors', 'Ezz Al Leith']);
    expect(order('recent')).toEqual(['Lamar', 'Ezz Al Leith', 'Vercors']);
  });

  it('does not change the list it was given', () => {
    sortHorses(horses, 'az', trainerName, 'en');
    expect(horses).toEqual([vercors, ezz, lamar]);
  });
});
