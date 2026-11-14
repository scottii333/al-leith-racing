import { getAllPosts } from '@/features/post/all-posts';

import { choiceOf, EVERY_UPDATE, filterCount, filterFeed, filterOf } from './feed-filter';

const posts = getAllPosts();
const textsOf = (post: (typeof posts)[number]) => [post.author.key, post.horse];
const burke = posts.filter((post) => post.author.key === 'burke');

describe('the owner feed filter', () => {
  it('shows every update with nothing chosen', () => {
    expect(filterFeed(posts, EVERY_UPDATE, '', textsOf)).toHaveLength(posts.length);
    expect(filterCount(EVERY_UPDATE)).toBe(0);
  });

  it('shows only the chosen trainers', () => {
    const shown = filterFeed(posts, { trainers: ['burke'] }, '', textsOf);
    expect(shown).toEqual(burke);
  });

  it('hides the updates already watched when Unseen was turned on', () => {
    const first = burke[0];
    if (!first) throw new Error('Karl Burke has no sample update');
    const filter = { trainers: ['burke' as const], hidden: new Set([first.key]) };
    expect(filterFeed(posts, filter, '', textsOf)).toEqual(burke.slice(1));
    expect(filterCount(filter)).toBe(2);
  });

  it('searches the trainer and the horse', () => {
    const shown = filterFeed(posts, EVERY_UPDATE, 'ezz', textsOf);
    expect(shown.map((post) => post.horse)).toEqual(['Ezz Al Leith']);
  });
});

describe('the Updates filter sheet', () => {
  const watched = () => new Set(['a']);

  it('turns the choice into a filter; Unseen notes what was watched by then', () => {
    const chosen = filterOf({ trainers: ['burke'], unseen: false }, EVERY_UPDATE, watched, 14);
    expect(chosen).toEqual({ trainers: ['burke'] });
    const unseen = filterOf({ trainers: [], unseen: true }, EVERY_UPDATE, watched, 14);
    expect(unseen.hidden).toEqual(new Set(['a']));
  });

  it('keeps what an Unseen already on had hidden, so a playing video stays', () => {
    const earlier = { trainers: [], hidden: new Set(['b']) };
    const again = filterOf({ trainers: [], unseen: true }, earlier, watched, 14);
    expect(again.hidden).toBe(earlier.hidden);
  });

  it('saves every trainer ticked as every trainer, and reads a filter back', () => {
    const every = filterOf(
      { trainers: ['burke', 'cintra'], unseen: false },
      EVERY_UPDATE,
      watched,
      2,
    );
    expect(every).toEqual({ trainers: [] });
    expect(choiceOf({ trainers: ['burke'], hidden: new Set() })).toEqual({
      trainers: ['burke'],
      unseen: true,
    });
  });
});
