import { getAllPosts } from '@/features/post/all-posts';
import { getPerson } from '@/lib/data/community';
import { getStableHorses } from '@/lib/data/stable-horses';

import { buildProfile, inRowsOf } from './profile-data';

const profileOf = (key: string) => {
  const person = getPerson(key);
  if (!person) throw new Error(`${key} is missing`);
  return buildProfile(person, getAllPosts(), getStableHorses());
};

describe('buildProfile', () => {
  it("shows only the person's own updates", () => {
    const burke = profileOf('burke');
    expect(burke.posts.length).toBeGreaterThan(0);
    expect(burke.posts.every((post) => post.author.key === 'burke')).toBe(true);
  });

  it("lists the person's horses from the owner's list", () => {
    expect(profileOf('burke').horses.map((horse) => horse.name)).toContain('Miss Yechance');
    expect(profileOf('cintra').horses).toHaveLength(15);
  });

  it('has no cover photo of its own: every profile shares the Al Leith background (R13)', () => {
    expect(Object.keys(profileOf('burke')).sort()).toEqual(['horses', 'person', 'posts']);
    expect(Object.keys(profileOf('watson')).sort()).toEqual(['horses', 'person', 'posts']);
  });
});

describe('inRowsOf', () => {
  it('splits the posts into rows of three, the last row holding what is left', () => {
    expect(inRowsOf([1, 2, 3, 4, 5, 6, 7], 3)).toEqual([[1, 2, 3], [4, 5, 6], [7]]);
    expect(inRowsOf([], 3)).toEqual([]);
  });
});
