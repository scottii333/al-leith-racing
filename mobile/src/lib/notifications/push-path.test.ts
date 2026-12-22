import { pushDataOf, pushPath } from './push-path';

const ID = '01900000-0000-7000-8000-0000000000a1';

describe('pushPath', () => {
  it.each(['newPost', 'postLiked', 'newComment', 'newReply'])('opens the update for %s', (kind) => {
    expect(pushPath({ kind, updateId: ID }, true)).toBe(`/members/post/${ID}`);
  });

  it('opens the report of a new win, for a member and for a visitor', () => {
    const data = { kind: 'newWin', winId: ID, slug: 'al-laith_2026' };
    expect(pushPath(data, true)).toBe('/win/al-laith_2026');
    expect(pushPath(data, false)).toBe('/win/al-laith_2026');
  });

  it('opens the race, the race list, the horses and the report', () => {
    expect(pushPath({ kind: 'raceAdded', raceEntryId: ID }, true)).toBe(`/members/race/${ID}`);
    expect(pushPath({ kind: 'raceDay', raceDayId: ID }, true)).toBe('/members/races');
    expect(pushPath({ kind: 'horseAdded', horseId: ID }, true)).toBe('/members/horses');
    expect(pushPath({ kind: 'newReport', reportId: ID }, true)).toBe(`/members/admin-report/${ID}`);
  });

  it('falls back to a list when the id is missing', () => {
    expect(pushPath({ kind: 'newPost' }, true)).toBe('/members/home');
    expect(pushPath({ kind: 'raceAdded' }, true)).toBe('/members/races');
    expect(pushPath({ kind: 'newReport' }, true)).toBe('/members/account');
  });

  it('opens the Notifications page for anything it cannot place', () => {
    expect(pushPath({ kind: 'newWin' }, false)).toBe('/notifications');
    expect(pushPath({ kind: 'newWin' }, true)).toBe('/members/notifications');
    expect(pushPath({ kind: 'somethingNew' }, true)).toBe('/members/notifications');
    expect(pushPath({}, false)).toBe('/notifications');
    expect(pushPath(undefined, true)).toBe('/members/notifications');
    expect(pushPath('x', true)).toBe('/members/notifications');
  });

  it('never opens a made-up address: ids are escaped, and a page of another shape is refused', () => {
    expect(pushPath({ kind: 'newPost', updateId: '../../x?y=1' }, true)).toBe(
      '/members/notifications',
    );
    expect(pushPath({ kind: 'newWin', slug: 'https://evil.example' }, false)).toBe(
      '/notifications',
    );
    expect(pushPath({ path: 'https://evil.example', kind: 'raceDay' }, true)).toBe(
      '/members/races',
    );
  });
});

describe('pushDataOf', () => {
  it('reads a real push from the trigger payload', () => {
    const payload = { aps: {}, kind: 'raceDay' };
    expect(pushDataOf(undefined, { type: 'push', payload })).toBe(payload);
  });

  it('reads anything else from the content data', () => {
    const data = { kind: 'raceDay' };
    expect(pushDataOf(data, { type: 'timeInterval' })).toBe(data);
    expect(pushDataOf(data, { type: 'push' })).toBe(data);
    expect(pushDataOf(data, null)).toBe(data);
  });

  it('reads an Android push from the content data, where every value is plain text', () => {
    const data = { kind: 'newPost', updateId: ID, 'google.message_id': '0:1' };
    expect(pushDataOf(data, { type: 'push', channelId: 'default' })).toBe(data);
    expect(pushPath(pushDataOf(data, { type: 'push' }), true)).toBe(`/members/post/${ID}`);
  });

  it('falls back to the Android message data when the content data has no kind', () => {
    const remote = { kind: 'raceDay' };
    const trigger = { type: 'push', remoteMessage: { data: remote } };
    expect(pushDataOf({}, trigger)).toBe(remote);
    expect(pushDataOf(undefined, trigger)).toBe(remote);
  });

  it('keeps the content data when it already has a kind', () => {
    const data = { kind: 'horseAdded' };
    const trigger = { type: 'push', remoteMessage: { data: { kind: 'raceDay' } } };
    expect(pushDataOf(data, trigger)).toBe(data);
  });
});
