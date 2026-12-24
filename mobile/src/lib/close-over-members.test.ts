import { closeOverMembers } from './close-over-members';

/** The app's stack of whole screens inside the router's own one, as `getRootState` gives it. */
function screens(...names: string[]) {
  const app = { key: 'app', index: names.length - 1, routes: names.map((name) => ({ name })) };
  return { key: 'root', index: 0, routes: [{ name: '__root', state: app }] };
}

describe('closeOverMembers', () => {
  it('closes the public pages opened from Updates, before a members page opens', () => {
    expect(closeOverMembers('/members/post/1', screens('index', 'members', '(tabs)'))).toEqual({
      type: 'POP',
      payload: { count: 1 },
      target: 'app',
    });
  });

  it('closes every page over the members area, such as a race report opened from the public pages', () => {
    const open = screens('index', 'members', '(tabs)', 'win/[key]');
    expect(closeOverMembers('/members/(horses)/horses', open)?.payload.count).toBe(2);
  });

  it('closes nothing when the members area is already on top', () => {
    expect(closeOverMembers('/members/post/1', screens('index', 'members'))).toBeUndefined();
  });

  it('closes nothing when no members area is open', () => {
    expect(closeOverMembers('/members/post/1', screens('index', '(tabs)'))).toBeUndefined();
    expect(closeOverMembers('/members/post/1', undefined)).toBeUndefined();
  });

  it('leaves the public pages open for a public page, such as a race report', () => {
    const open = screens('index', 'members', '(tabs)');
    expect(closeOverMembers('/win/laith-2026', open)).toBeUndefined();
  });
});
