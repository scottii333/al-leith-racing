import { nameAfterThe } from './name-after-the';

describe('nameAfterThe', () => {
  it.each(['The Ghaf Tree Stakes', 'THE Ghaf Tree Stakes', 'the Ghaf Tree Stakes'])(
    'drops the leading "the" of %s that the sentence already says',
    (name) => {
      expect(nameAfterThe(name)).toBe('Ghaf Tree Stakes');
    },
  );

  it.each(["Prix de l'Abbaye de Longchamp", 'Theory Handicap', 'سباق الغاف'])(
    'leaves %s as it is',
    (name) => {
      expect(nameAfterThe(name)).toBe(name);
    },
  );
});
