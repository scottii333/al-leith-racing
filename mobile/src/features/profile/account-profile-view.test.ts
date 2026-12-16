import type { FeedPost } from '@/features/members/feed-post';
import type { ServerHorse } from '@/lib/api/horses';

import { accountProfileChoice } from './account-profile-view';

const KARL = { id: '01900000-0000-7000-8000-00000000000c', name: 'Karl Burke' };
const ANTONIO = { id: '01900000-0000-7000-8000-00000000000d', name: 'Antonio Cintra' };
const post: FeedPost = {
  key: 'u-1',
  createdAt: '2026-12-16T09:30:00.000Z',
  author: KARL,
  horse: 'Miss Yechance',
  media: [],
};
// A horse Karl Burke trains together with Antonio Cintra, so our server sends Karl both names.
const shared: ServerHorse = {
  id: 'h-1',
  key: 'miss-yechance',
  name: 'Miss Yechance',
  trainers: [KARL, ANTONIO],
};
const owner = { role: 'owner' as const, userId: '01900000-0000-7000-8000-0000000000aa' };
const karl = { role: 'trainer' as const, userId: KARL.id };
const loaded = {
  posts: [post],
  horses: [shared],
  postState: 'ready' as const,
  horseState: 'ready' as const,
};

describe('accountProfileChoice', () => {
  it("shows owners and the admin a trainer account's profile", () => {
    expect(accountProfileChoice({ ...loaded, key: KARL.id, session: owner })).toEqual({
      show: 'profile',
      account: KARL,
    });
    expect(accountProfileChoice({ ...loaded, key: ANTONIO.id, session: owner })).toEqual({
      show: 'profile',
      account: ANTONIO,
    });
  });

  it('shows a trainer their own profile', () => {
    expect(accountProfileChoice({ ...loaded, key: KARL.id, session: karl })).toEqual({
      show: 'profile',
      account: KARL,
    });
  });

  it('never shows a trainer another trainer, even one named on a horse they share (R3)', () => {
    expect(accountProfileChoice({ ...loaded, key: ANTONIO.id, session: karl })).toEqual({
      show: 'not-found',
    });
  });

  it('is not found for an account in neither list, or a link that is not an account id', () => {
    const other = '01900000-0000-7000-8000-0000000000ff';
    expect(accountProfileChoice({ ...loaded, key: other, session: owner }).show).toBe('not-found');
    expect(accountProfileChoice({ ...loaded, key: 'burke', session: owner }).show).toBe(
      'not-found',
    );
  });

  it('is not found when signed out', () => {
    expect(accountProfileChoice({ ...loaded, key: KARL.id, session: undefined }).show).toBe(
      'not-found',
    );
  });

  it('waits while the lists load: nothing at first, then the shimmer', () => {
    const waiting = { posts: undefined, horses: undefined, key: KARL.id, session: owner };
    expect(accountProfileChoice({ ...waiting, postState: 'quiet', horseState: 'quiet' }).show).toBe(
      'quiet',
    );
    expect(
      accountProfileChoice({ ...waiting, postState: 'shimmer', horseState: 'ready' }).show,
    ).toBe('shimmer');
  });

  it('says it could not load when a list failed and the account is not found yet', () => {
    const failed = {
      posts: undefined,
      horses: [],
      key: KARL.id,
      session: owner,
      postState: 'problem' as const,
      horseState: 'ready' as const,
    };
    expect(accountProfileChoice(failed).show).toBe('problem');
  });
});
