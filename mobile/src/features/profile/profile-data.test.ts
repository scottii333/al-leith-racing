import type { FeedPost } from '@/features/members/feed-post';
import type { ServerHorse } from '@/lib/api/horses';
import { getPerson } from '@/lib/data/community';
import { getStableHorses } from '@/lib/data/stable-horses';

import { buildProfile, findAccount, inRowsOf } from './profile-data';

const KARL = { id: 'acct-karl', name: 'Karl Burke' };
const ANTONIO = { id: 'acct-antonio', name: 'Antonio Cintra' };
const post = (key: string, author = KARL): FeedPost => ({
  key,
  createdAt: '2026-12-16T09:30:00.000Z',
  author,
  horse: 'Miss Yechance',
  media: [],
});
const posts = [post('u-1'), post('u-2', ANTONIO), post('u-3')];

const profileOf = (key: string) => {
  const person = getPerson(key);
  if (!person) throw new Error(`${key} is missing`);
  const owner = { id: key, name: key, role: 'Trainer', member: person.member };
  return buildProfile(owner, posts, getStableHorses());
};

describe('buildProfile', () => {
  it("shows only the account's own updates", () => {
    const owner = { ...KARL, role: 'Trainer' };
    const profile = buildProfile(owner, posts, []);
    expect(profile.posts.map((one) => one.key)).toEqual(['u-1', 'u-3']);
  });

  it('shows no updates for a Team page trainer, who never posts (decision 0063)', () => {
    expect(profileOf('burke').posts).toEqual([]);
  });

  it("lists the person's horses from the owner's list", () => {
    expect(profileOf('burke').horses.map((horse) => horse.name)).toContain('Miss Yechance');
    expect(profileOf('cintra').horses).toHaveLength(15);
  });

  it('has no cover photo of its own: every profile shares the Al Leith background (R13)', () => {
    expect(Object.keys(profileOf('burke')).sort()).toEqual(['horses', 'owner', 'posts']);
    expect(Object.keys(profileOf('watson')).sort()).toEqual(['horses', 'owner', 'posts']);
  });

  it("never gives a trainer's account the Team page's horses (decision 0063)", () => {
    const owner = { ...KARL, role: 'Trainer' };
    const profile = buildProfile(owner, [], getStableHorses());
    expect(profile.horses).toEqual([]);
    expect(profile.owner.member).toBeUndefined();
  });

  it("shows a trainer's own account the horses our server keeps for it", () => {
    const owner = { id: 'acct-karl', name: 'Karl Burke', role: 'Trainer' };
    const fromServer = {
      key: 'sample-star',
      name: 'Sample Star',
      trainers: [],
      accounts: [{ id: 'acct-karl', name: 'Karl Burke' }],
      details: {},
      wins: [],
    };
    expect(buildProfile(owner, [], [fromServer]).horses).toEqual([fromServer]);
  });
});

describe('findAccount', () => {
  const horse: ServerHorse = {
    id: 'h-1',
    key: 'sample-star',
    name: 'Sample Star',
    trainers: [ANTONIO],
  };

  it('finds the account from its updates, else from the horses it trains', () => {
    expect(findAccount(KARL.id, posts, [])).toEqual(KARL);
    expect(findAccount(ANTONIO.id, [], [horse])).toEqual(ANTONIO);
  });

  it('finds nothing for an account our server did not send, or before anything loads', () => {
    expect(findAccount('acct-other', posts, [horse])).toBeUndefined();
    expect(findAccount(KARL.id, undefined, undefined)).toBeUndefined();
  });
});

describe('inRowsOf', () => {
  it('splits the posts into rows of three, the last row holding what is left', () => {
    expect(inRowsOf([1, 2, 3, 4, 5, 6, 7], 3)).toEqual([[1, 2, 3], [4, 5, 6], [7]]);
    expect(inRowsOf([], 3)).toEqual([]);
  });
});
