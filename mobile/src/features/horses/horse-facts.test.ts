import { buildListedHorses } from '@/features/public-content/listed-horses';
import { buildPublicViews } from '@/features/public-content/public-views';
import { SNAPSHOT } from '@/lib/content/snapshot';
import type { StableHorse } from '@/lib/data/stable-horses';

import { horseFacts, trainerNames } from './horse-facts';

const names = {
  trainer: (key: string) => `Name of ${key}`,
  bredIn: (code: string) => `Country ${code}`,
};
const vercors = buildListedHorses(SNAPSHOT, buildPublicViews(SNAPSHOT, 'en').wins).find(
  (horse) => horse.key === 'vercors',
);
if (!vercors) throw new Error('Vercors is missing');

describe('horseFacts', () => {
  it('always shows the seven rows in the canvas order, empty until they are entered', () => {
    const facts = horseFacts({ ...vercors, bredIn: undefined }, names);
    expect(facts.map((fact) => fact.key)).toEqual([
      'age',
      'sex',
      'breed',
      'sire',
      'dam',
      'bredIn',
      'trainer',
    ]);
    expect(facts.find((fact) => fact.key === 'bredIn')?.value).toBeUndefined();
  });

  it("adds where the horse was bred and both trainers from the owner's list", () => {
    const facts = horseFacts(vercors, names);
    expect(facts.find((fact) => fact.key === 'bredIn')?.value).toBe('Country IRE');
    expect(facts.find((fact) => fact.key === 'trainer')?.value).toBe(
      'Name of antonio-cintra, Name of julio-olascoaga',
    );
  });

  it('shows each entered detail in the order breed, sire, dam', () => {
    const entered: StableHorse = {
      ...vercors,
      bredIn: undefined,
      details: {
        age: 5,
        sex: 'Gelding',
        breed: 'Thoroughbred',
        sire: 'A',
        dam: 'B',
      },
    };
    expect(horseFacts(entered, names).map((fact) => [fact.key, fact.value])).toEqual([
      ['age', '5'],
      ['sex', 'Gelding'],
      ['breed', 'Thoroughbred'],
      ['sire', 'A'],
      ['dam', 'B'],
      ['bredIn', undefined],
      ['trainer', 'Name of antonio-cintra, Name of julio-olascoaga'],
    ]);
  });

  it("works out a trainer's horse's age from the year foaled, and translates the sex", () => {
    const added: StableHorse = {
      key: 'sample-star',
      name: 'Sample Star',
      trainers: ['karl-burke'],
      details: { sex: 'colt', foaled: 2023 },
      wins: [],
    };
    const facts = horseFacts(added, { ...names, sex: (value) => `Sex ${value}`, year: 2026 });
    expect(facts.slice(0, 2).map((fact) => [fact.key, fact.value])).toEqual([
      ['age', '3'],
      ['sex', 'Sex colt'],
    ]);
  });

  it('says the breed in the language and leaves the details not entered empty', () => {
    const some: StableHorse = {
      ...vercors,
      bredIn: undefined,
      details: { breed: 'Arabian', dam: 'B' },
    };
    const facts = horseFacts(some, { ...names, breed: (value) => `Breed ${value}` });
    expect(facts.map((fact) => [fact.key, fact.value])).toEqual([
      ['age', undefined],
      ['sex', undefined],
      ['breed', 'Breed Arabian'],
      ['sire', undefined],
      ['dam', 'B'],
      ['bredIn', undefined],
      ['trainer', 'Name of antonio-cintra, Name of julio-olascoaga'],
    ]);
  });

  it('joins the Team page names of a listed horse with commas', () => {
    expect(trainerNames({ trainers: ['karl-burke', 'antonio-cintra'] }, names.trainer)).toBe(
      'Name of karl-burke, Name of antonio-cintra',
    );
  });

  it("uses the accounts' own names on a horse from our server", () => {
    const accounts = [{ id: 'account-1', name: 'Karl Burke' }];
    expect(trainerNames({ trainers: [], accounts }, names.trainer)).toBe('Karl Burke');
  });
});
