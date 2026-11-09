import { getMember } from '@/lib/data/team';
import { getAllWins } from '@/lib/data/wins';

import { buildSamplePosts, findPost, firstPhoto, photoIndex, postsBy } from './sample-posts';

describe('buildSamplePosts', () => {
  const posts = buildSamplePosts(getAllWins(), getMember, 6);

  it('gives at most the number asked for, newest win first', () => {
    expect(posts.length).toBeLessThanOrEqual(6);
    expect(posts[0]?.win.key).toBe('karama');
  });

  it('only uses wins whose trainer is on the team, and that trainer is the author', () => {
    for (const post of posts) {
      expect(post.win.trainers[0]).toBe(post.author.key);
    }
    expect(posts.map((post) => post.win.trainers.length > 0).every(Boolean)).toBe(true);
  });

  it('shows two photos when the win has a race-day photo, otherwise one', () => {
    const karama = posts.find((post) => post.win.key === 'karama');
    expect(karama?.media).toHaveLength(2);
    const single = posts.find((post) => !post.win.newsPhoto);
    expect(single?.media).toHaveLength(1);
  });

  it('gives every post its own key', () => {
    const keys = posts.map((post) => post.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('skips a win whose trainer cannot be found', () => {
    expect(buildSamplePosts(getAllWins(), () => undefined, 6)).toEqual([]);
  });
});

describe('firstPhoto', () => {
  const [post] = buildSamplePosts(getAllWins(), getMember, 1);

  it('gives the first photo, skipping a video before it', () => {
    if (!post) throw new Error('no sample post');
    const photo = { kind: 'photo' as const, source: { uri: 'file:///win.jpg' } };
    const video = { kind: 'video' as const, uri: 'file:///race.mp4' };
    expect(firstPhoto({ ...post, media: [video, photo] })).toBe(photo.source);
  });

  it('gives nothing when the post only has videos', () => {
    if (!post) throw new Error('no sample post');
    expect(firstPhoto({ ...post, media: [{ kind: 'video', uri: 'file:///race.mp4' }] })).toBe(
      undefined,
    );
  });
});

describe('photoIndex', () => {
  it('rounds to the nearest photo and stays inside the list', () => {
    expect(photoIndex(0, 390, 2)).toBe(0);
    expect(photoIndex(250, 390, 2)).toBe(1);
    expect(photoIndex(5000, 390, 2)).toBe(1);
    expect(photoIndex(-40, 390, 2)).toBe(0);
  });

  it('is safe before the width is known', () => {
    expect(photoIndex(100, 0, 3)).toBe(0);
    expect(photoIndex(100, 390, 0)).toBe(0);
  });
});

describe('findPost', () => {
  const posts = buildSamplePosts(getAllWins(), getMember, 50);

  it('finds a post only by a real key (keys come from links)', () => {
    const first = posts[0];
    if (!first) throw new Error('no sample posts');
    expect(findPost(posts, first.key)).toBe(first);
    expect(findPost(posts, 'not-a-post')).toBeUndefined();
    expect(findPost(posts, [first.key])).toBeUndefined();
    expect(findPost(posts, undefined)).toBeUndefined();
  });
});

describe('postsBy', () => {
  const all = buildSamplePosts(getAllWins(), getMember, getAllWins().length);

  it("keeps only one trainer's own posts", () => {
    const burke = postsBy(all, 'burke');
    expect(burke.length).toBeGreaterThan(0);
    expect(burke.every((post) => post.author.key === 'burke')).toBe(true);
  });

  it('gives nothing for a trainer who has not posted', () => {
    expect(postsBy(all, 'nobody')).toEqual([]);
  });
});
