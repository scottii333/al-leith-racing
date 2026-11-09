import { SAMPLE_VIDEOS } from '@/lib/data/sample-videos';
import { getMember, getTeam } from '@/lib/data/team';
import { TEAM_HORSES } from '@/lib/data/team-horses';

import { buildSampleUpdates, findPost, firstPhoto, photoIndex, postsBy } from './sample-posts';

const build = (perTrainer = 2) =>
  buildSampleUpdates({
    team: getTeam(),
    horsesOf: (trainer) => TEAM_HORSES[trainer],
    videos: SAMPLE_VIDEOS,
    perTrainer,
  });

describe('buildSampleUpdates', () => {
  const posts = build();

  it('gives every trainer on the team their own sample updates', () => {
    for (const member of getTeam()) {
      expect(postsBy(posts, member.key).length).toBeGreaterThan(0);
    }
  });

  it("is about one of the trainer's own horses, named without the country", () => {
    for (const post of posts) {
      const names = TEAM_HORSES[post.author.key].map((listed) =>
        listed.replace(/ \([A-Z]+\)$/, ''),
      );
      expect(names).toContain(post.horse);
    }
    expect(posts.some((post) => post.horse === 'Lamar')).toBe(true);
  });

  it('is video only, marked as a sample, with a clip from the licensed list', () => {
    const clips = SAMPLE_VIDEOS.map((video) => video.uri);
    for (const post of posts) {
      expect(post.sample).toBe(true);
      expect(post.media.every((item) => item.kind === 'video' && clips.includes(item.uri))).toBe(
        true,
      );
    }
  });

  it('lets trainers take turns, and gives every update its own key', () => {
    expect(posts[0]?.author.key).not.toBe(posts[1]?.author.key);
    const keys = posts.map((post) => post.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('gives at most the number asked for per trainer, and nothing without clips', () => {
    expect(postsBy(build(1), 'cintra')).toHaveLength(1);
    expect(
      buildSampleUpdates({
        team: getTeam(),
        horsesOf: (trainer) => TEAM_HORSES[trainer],
        videos: [],
        perTrainer: 2,
      }),
    ).toEqual([]);
  });
});

describe('the sample video list', () => {
  it('only streams clips over a secure connection from Mixkit', () => {
    for (const video of SAMPLE_VIDEOS) {
      expect(video.uri).toMatch(/^https:\/\/assets\.mixkit\.co\/.+\.mp4$/);
      expect(video.page).toMatch(/^https:\/\/mixkit\.co\/free-stock-video\//);
    }
  });
});

describe('firstPhoto', () => {
  const [post] = build();

  it('gives the first photo, skipping a video before it', () => {
    if (!post) throw new Error('no sample post');
    const photo = { kind: 'photo' as const, source: { uri: 'file:///win.jpg' } };
    const video = { kind: 'video' as const, uri: 'file:///race.mp4' };
    expect(firstPhoto({ ...post, media: [video, photo] })).toBe(photo.source);
  });

  it('gives nothing when the update only has videos', () => {
    if (!post) throw new Error('no sample post');
    expect(firstPhoto(post)).toBeUndefined();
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
  const posts = build();

  it('finds an update only by a real key (keys come from links)', () => {
    const first = posts[0];
    if (!first) throw new Error('no sample posts');
    expect(findPost(posts, first.key)).toBe(first);
    expect(findPost(posts, 'not-a-post')).toBeUndefined();
    expect(findPost(posts, [first.key])).toBeUndefined();
    expect(findPost(posts, undefined)).toBeUndefined();
  });
});

describe('postsBy', () => {
  const all = build();

  it("keeps only one trainer's own updates", () => {
    const burke = postsBy(all, 'burke');
    expect(burke).toHaveLength(2);
    expect(burke.every((post) => post.author.key === 'burke')).toBe(true);
    expect(getMember('burke')).toBeDefined();
  });

  it('gives nothing for someone who has not posted', () => {
    expect(postsBy(all, 'nobody')).toEqual([]);
  });
});
