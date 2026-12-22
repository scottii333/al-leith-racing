import { isRefreshing, startRefreshing } from './refreshing';

describe('startRefreshing', () => {
  it('is on from the start until the end', () => {
    expect(isRefreshing()).toBe(false);
    const end = startRefreshing();
    expect(isRefreshing()).toBe(true);
    end();
    expect(isRefreshing()).toBe(false);
  });

  it('stays on until every pull has ended', () => {
    const first = startRefreshing();
    const second = startRefreshing();
    first();
    expect(isRefreshing()).toBe(true);
    second();
    expect(isRefreshing()).toBe(false);
  });

  it('ignores a second end of the same pull', () => {
    const first = startRefreshing();
    const second = startRefreshing();
    first();
    first();
    expect(isRefreshing()).toBe(true);
    second();
    expect(isRefreshing()).toBe(false);
  });
});
