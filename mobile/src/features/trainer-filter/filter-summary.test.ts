import { listSummary, summaryLine, trainersPart } from './filter-summary';

const nameOf = (key: string) => (key === 'cintra' ? 'Antonio Cintra' : key);
const several = (count: number) => `${count} trainers`;

describe('the line under the search bar', () => {
  it('joins what is on with dots and skips what is off', () => {
    expect(summaryLine(['5 races', 'Antonio Cintra'])).toBe('5 races · Antonio Cintra');
    expect(summaryLine(['26 updates', undefined, ''])).toBe('26 updates');
  });

  it('names one trainer, counts several, and says nothing for every trainer', () => {
    expect(trainersPart(['cintra'], nameOf, several)).toBe('Antonio Cintra');
    expect(trainersPart(['cintra', 'burke'], nameOf, several)).toBe('2 trainers');
    expect(trainersPart([], nameOf, several)).toBeUndefined();
  });
});

describe('the line of a whole list', () => {
  const words = { count: '5 races', zero: 'No races' };
  const rest = ['Karl Burke', 'Soonest first'];

  it('shows the count and what is on once the list is in', () => {
    expect(listSummary({ loaded: true, failed: false, count: 5 }, words, rest)).toBe(
      '5 races · Karl Burke · Soonest first',
    );
  });

  it('says only the zero word when nothing is listed, matches or could be loaded', () => {
    expect(listSummary({ loaded: true, failed: false, count: 0 }, words, rest)).toBe('No races');
    expect(listSummary({ loaded: false, failed: true, count: 0 }, words, rest)).toBe('No races');
  });

  it('leaves the count out while the first answer is on its way', () => {
    expect(listSummary({ loaded: false, failed: false, count: 0 }, words, rest)).toBe(
      'Karl Burke · Soonest first',
    );
  });
});
