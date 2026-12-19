import { getHorse, type StableHorse } from '@/lib/data/stable-horses';

import { horseFacts, trainerNames } from './horse-facts';

const names = {
  trainer: (key: string) => `Name of ${key}`,
  bredIn: (code: string) => `Country ${code}`,
};
const vercors = getHorse('vercors');
if (!vercors) throw new Error('Vercors is missing');

describe('horseFacts', () => {
  it('always shows the eight rows in the canvas order, empty until they are entered', () => {
    const facts = horseFacts({ ...vercors, bredIn: undefined }, names);
    expect(facts.map((fact) => fact.key)).toEqual([
      'age',
      'sex',
      'breed',
      'colour',
      'sire',
      'dam',
      'bredIn',
      'trainer',
    ]);
    expect(facts.find((fact) => fact.key === 'bredIn')?.value).toBeUndefined();
    expect(facts.find((fact) => fact.key === 'colour')?.value).toBeUndefined();
  });

  it("adds where the horse was bred and both trainers from the owner's list", () => {
    const facts = horseFacts(vercors, names);
    expect(facts.find((fact) => fact.key === 'bredIn')?.value).toBe('Country IRE');
    expect(facts.find((fact) => fact.key === 'trainer')?.value).toBe(
      'Name of cintra, Name of olascoaga',
    );
  });

  it('shows each entered detail in the order breed, colour, sire, dam', () => {
    const entered: StableHorse = {
      ...vercors,
      bredIn: undefined,
      details: {
        age: 5,
        sex: 'Gelding',
        breed: 'Thoroughbred',
        sire: 'A',
        dam: 'B',
        colour: 'Bay',
      },
    };
    expect(horseFacts(entered, names).map((fact) => [fact.key, fact.value])).toEqual([
      ['age', '5'],
      ['sex', 'Gelding'],
      ['breed', 'Thoroughbred'],
      ['colour', 'Bay'],
      ['sire', 'A'],
      ['dam', 'B'],
      ['bredIn', undefined],
      ['trainer', 'Name of cintra, Name of olascoaga'],
    ]);
  });

  it("works out a trainer's horse's age from the year foaled, and translates the sex", () => {
    const added: StableHorse = {
      key: 'sample-star',
      name: 'Sample Star',
      trainers: ['burke'],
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
      ['colour', undefined],
      ['sire', undefined],
      ['dam', 'B'],
      ['bredIn', undefined],
      ['trainer', 'Name of cintra, Name of olascoaga'],
    ]);
  });

  it('joins the Team page names of a listed horse with commas', () => {
    expect(trainerNames({ trainers: ['burke', 'cintra'] }, names.trainer)).toBe(
      'Name of burke, Name of cintra',
    );
  });

  it("uses the accounts' own names on a horse from our server", () => {
    const accounts = [{ id: 'account-1', name: 'Karl Burke' }];
    expect(trainerNames({ trainers: [], accounts }, names.trainer)).toBe('Karl Burke');
  });
});
