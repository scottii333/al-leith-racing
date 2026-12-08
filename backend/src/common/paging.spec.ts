import { toPage } from './paging.js';

describe('toPage', () => {
  it('gives the next cursor only when one row more than the page arrived', () => {
    expect(toPage([1, 2, 3], 2, String)).toEqual({ items: [1, 2], next: '2' });
    expect(toPage([1, 2], 2, String)).toEqual({ items: [1, 2], next: null });
    expect(toPage([], 2, String)).toEqual({ items: [], next: null });
  });
});
