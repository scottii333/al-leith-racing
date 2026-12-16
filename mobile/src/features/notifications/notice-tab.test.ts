import { tabOfList } from './notice-tab';

describe('tabOfList', () => {
  it('names the tab of a list link', () => {
    expect(tabOfList('/members/(races)/races')).toBe('(races)');
    expect(tabOfList('/members/(horses)/horses')).toBe('(horses)');
  });

  it('leaves pages inside a tab to a normal push', () => {
    expect(tabOfList('/members/race/abc')).toBeUndefined();
    expect(tabOfList('/members/horse/sample-star')).toBeUndefined();
    expect(tabOfList('/members/races')).toBeUndefined();
    expect(tabOfList('/members/(races)/race/abc')).toBeUndefined();
  });
});
