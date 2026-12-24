import { Platform } from 'react-native';

import { isRefreshing, showsRefreshingPill, startRefreshing } from './refreshing';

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

describe('showsRefreshingPill', () => {
  afterEach(() => jest.restoreAllMocks());

  it('shows the pill on an iPhone only while a page is refreshing', () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    expect(showsRefreshingPill()).toBe(false);
    const end = startRefreshing();
    expect(showsRefreshingPill()).toBe(true);
    end();
    expect(showsRefreshingPill()).toBe(false);
  });

  it('never shows it on Android, which has its own spinner in plain sight', () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const end = startRefreshing();
    expect(showsRefreshingPill()).toBe(false);
    end();
  });
});
