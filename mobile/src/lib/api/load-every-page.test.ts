import { loadEveryPage } from '@/lib/api/load-every-page';

describe('loadEveryPage', () => {
  it('asks again until there is no next page', async () => {
    const left = [true, true, false];
    const fetchNext = jest.fn(() => Promise.resolve({ hasNextPage: left.shift() ?? false }));
    await loadEveryPage(fetchNext);
    expect(fetchNext).toHaveBeenCalledTimes(3);
  });

  it('asks once when the list is already whole', async () => {
    const fetchNext = jest.fn(() => Promise.resolve({ hasNextPage: false }));
    await loadEveryPage(fetchNext);
    expect(fetchNext).toHaveBeenCalledTimes(1);
  });
});
