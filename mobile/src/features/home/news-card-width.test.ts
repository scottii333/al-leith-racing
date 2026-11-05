import { newsCardWidth } from './news-card-width';

describe('newsCardWidth', () => {
  it('leaves room for the next card to peek in on the smallest phone', () => {
    const width = newsCardWidth(320);
    // Page margin (24) + card + gap (16) must still leave a visible sliver of the next card.
    expect(24 + width + 16).toBeLessThan(320);
  });

  it('takes most of the screen on a phone', () => {
    expect(newsCardWidth(390)).toBe(320);
  });

  it('is narrower than the screen share of a phone on a tablet, so several cards fit', () => {
    expect(newsCardWidth(744)).toBe(335);
    expect(newsCardWidth(1024)).toBeLessThan(1024 / 2);
  });
});
