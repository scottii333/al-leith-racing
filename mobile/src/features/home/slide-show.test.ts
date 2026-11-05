import { nextSlideIndex } from './slide-show';

describe('nextSlideIndex', () => {
  it('moves to the next photo', () => {
    expect(nextSlideIndex(0, 3)).toBe(1);
    expect(nextSlideIndex(1, 3)).toBe(2);
  });

  it('goes back to the first photo after the last', () => {
    expect(nextSlideIndex(2, 3)).toBe(0);
  });

  it('stays on the first photo when there are none', () => {
    expect(nextSlideIndex(0, 0)).toBe(0);
  });
});
