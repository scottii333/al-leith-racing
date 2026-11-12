import { getViews, recordView, resetViews, viewerOf, watchedBy, withView } from './update-views';

const khadija = { id: 'u-1', name: 'Khadija' };
const admin = { id: 'u-2' };

describe('viewerOf', () => {
  it('counts owners and the admin with an account id', () => {
    expect(viewerOf({ role: 'owner', fullName: 'Khadija', userId: 'u-1' })).toEqual(khadija);
    expect(viewerOf({ role: 'system_admin', userId: 'u-2' })).toEqual({
      id: 'u-2',
      name: undefined,
    });
  });

  it('never counts trainers, nobody signed in, or a pass without an id', () => {
    expect(viewerOf({ role: 'trainer', trainerKey: 'burke' })).toBeUndefined();
    expect(viewerOf(undefined)).toBeUndefined();
    expect(viewerOf({ role: 'owner', fullName: 'Khadija' })).toBeUndefined();
  });
});

describe('withView', () => {
  it('counts each person once, newest first', () => {
    let views = withView([], khadija, 1);
    views = withView(views, admin, 2);
    views = withView(views, khadija, 3);
    expect(views).toEqual([
      { ...khadija, at: 3 },
      { ...admin, at: 2 },
    ]);
  });
});

describe('recordView', () => {
  beforeEach(resetViews);

  it('keeps each update apart and ignores non-viewers', () => {
    recordView('update-a', khadija, 1);
    recordView('update-a', undefined, 2);
    expect(getViews('update-a')).toEqual([{ ...khadija, at: 1 }]);
    expect(getViews('update-b')).toEqual([]);
  });
});

describe('watchedBy', () => {
  beforeEach(resetViews);

  it('lists only the updates this person pressed Play on', () => {
    recordView('update-a', khadija, 1);
    recordView('update-b', admin, 2);
    expect([...watchedBy('u-1')]).toEqual(['update-a']);
    expect(watchedBy(undefined).size).toBe(0);
  });
});
