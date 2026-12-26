import { nameAfterThe } from './name-after-the';

describe('nameAfterThe', () => {
  it('drops the leading "The" that the sentence already says', () => {
    expect(nameAfterThe('The Ghaf Tree Stakes')).toBe('Ghaf Tree Stakes');
  });

  it.each(["Prix de l'Abbaye de Longchamp", 'Theory Handicap', 'سباق الغاف'])(
    'leaves %s as it is',
    (name) => {
      expect(nameAfterThe(name)).toBe(name);
    },
  );
});
