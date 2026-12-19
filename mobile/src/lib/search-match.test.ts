import { matchesQuery } from './search-match';

const texts = ['Miss Yechance', "Prix de l'Abbaye de Longchamp", 'ParisLongchamp'];

describe('matchesQuery', () => {
  it('ignores capital letters', () => {
    expect(matchesQuery(texts, 'miss YECHANCE')).toBe(true);
  });

  it('needs every word to be found, in any of the texts', () => {
    expect(matchesQuery(texts, 'yechance paris')).toBe(true);
    expect(matchesQuery(texts, 'yechance toulouse')).toBe(false);
  });

  it('ignores accents and Arabic vowel marks', () => {
    expect(matchesQuery(['François Dupré'], 'francois dupre')).toBe(true);
    expect(matchesQuery(['Francois'], 'françois')).toBe(true);
    expect(matchesQuery(['مُحَمَّد'], 'محمد')).toBe(true);
  });

  it('ignores extra spaces', () => {
    expect(matchesQuery(texts, '  miss   yechance ')).toBe(true);
  });

  it('matches everything when nothing is typed', () => {
    expect(matchesQuery(texts, '')).toBe(true);
    expect(matchesQuery(texts, '   ')).toBe(true);
  });
});
