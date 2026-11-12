import { getAllPosts } from '@/features/post/all-posts';
import { getPerson } from '@/lib/data/community';
import { getAllWins } from '@/lib/data/wins';
import { getStableHorses } from '@/lib/data/stable-horses';

import { buildProfile } from './profile-data';

const profileOf = (key: string) => {
  const person = getPerson(key);
  if (!person) throw new Error(`${key} is missing`);
  return buildProfile(person, getAllPosts(), getAllWins(), getStableHorses());
};

describe('buildProfile', () => {
  it("shows only the person's own updates, with their newest win's photo as the cover", () => {
    const burke = profileOf('burke');
    expect(burke.posts.length).toBeGreaterThan(0);
    expect(burke.posts.every((post) => post.author.key === 'burke')).toBe(true);
    const newest = getAllWins().find((win) => win.trainers.includes('burke'));
    expect(burke.cover).toBe(newest?.newsPhoto ?? newest?.photo);
  });

  it("lists the person's horses from the owner's list", () => {
    expect(profileOf('burke').horses.map((horse) => horse.name)).toContain('Miss Yechance');
    expect(profileOf('cintra').horses).toHaveLength(15);
  });

  it('has no cover for a trainer with no wins on record', () => {
    const watson = profileOf('watson');
    expect(watson.posts.length).toBeGreaterThan(0);
    expect(watson.cover).toBeUndefined();
  });
});
