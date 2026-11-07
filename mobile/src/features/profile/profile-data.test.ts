import { getPerson } from '@/lib/data/community';
import { getMember } from '@/lib/data/team';
import { getAllWins } from '@/lib/data/wins';

import { buildProfile } from './profile-data';

const profileOf = (key: string) => {
  const person = getPerson(key);
  if (!person) throw new Error(`${key} is missing`);
  return buildProfile(person, getAllWins(), getMember);
};

describe('buildProfile', () => {
  it("shows only the person's own posts, newest first, with the newest photo as the cover", () => {
    const burke = profileOf('burke');
    expect(burke.posts.length).toBeGreaterThan(0);
    expect(burke.posts.every((post) => post.author.key === 'burke')).toBe(true);
    const dates = burke.posts.map((post) => post.win.isoDate);
    expect([...dates].sort().reverse()).toEqual(dates);
    const newest = burke.posts[0]?.win;
    expect(burke.cover).toBe(newest?.newsPhoto ?? newest?.photo);
  });

  it("lists the person's horses from the owner's list", () => {
    expect(profileOf('burke').horses.map((horse) => horse.name)).toContain('Miss Yechance');
    expect(profileOf('cintra').horses).toHaveLength(15);
  });

  it('has no cover for someone who has not posted', () => {
    const watson = profileOf('watson');
    expect(watson.posts).toEqual([]);
    expect(watson.cover).toBeUndefined();
  });
});
