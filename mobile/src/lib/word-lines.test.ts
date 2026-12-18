import { wordLines } from '@/lib/word-lines';

describe('wordLines', () => {
  it('gives one line per word', () => {
    expect(wordLines('Miss Yechance')).toBe(2);
    expect(wordLines('Karl Burke')).toBe(2);
    expect(wordLines('Notifications')).toBe(1);
  });

  it('ignores extra spaces', () => {
    expect(wordLines('  Al   Leith  Racing ')).toBe(3);
  });

  it('is never less than one line, even for an empty name', () => {
    expect(wordLines('')).toBe(1);
    expect(wordLines('   ')).toBe(1);
  });
});
