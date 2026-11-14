import { summaryLine, trainersPart } from './filter-summary';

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
