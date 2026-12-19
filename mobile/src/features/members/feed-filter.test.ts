import type { FeedPost } from './feed-post';
import {
  choiceOf,
  countToShow,
  EVERY_UPDATE,
  filterCount,
  filterFeed,
  filterOf,
  watchedIds,
} from './feed-filter';

const KARL = { id: 'acct-karl', name: 'Karl Burke' };
const ANTONIO = { id: 'acct-antonio', name: 'Antonio Cintra' };
const post = (key: string, author: FeedPost['author'], horse: string): FeedPost => ({
  key,
  createdAt: '2026-12-16T09:30:00.000Z',
  author,
  horse,
  media: [],
  likes: { count: 0, mine: false },
  comments: 0,
});
const posts = [
  post('u-1', KARL, 'Miss Yechance'),
  post('u-2', ANTONIO, 'Ezz Al Leith'),
  post('u-3', KARL, 'Test Horse'),
];
const burke = posts.filter((one) => one.author.id === KARL.id);

describe('the owner feed filter', () => {
  it('shows every update with nothing chosen', () => {
    expect(filterFeed(posts, EVERY_UPDATE, '')).toHaveLength(posts.length);
    expect(filterCount(EVERY_UPDATE)).toBe(0);
  });

  it('shows only the chosen trainers', () => {
    const shown = filterFeed(posts, { trainers: [KARL.id] }, '');
    expect(shown).toEqual(burke);
  });

  it('hides the updates already watched when Unseen was turned on', () => {
    const first = burke[0];
    if (!first) throw new Error('Karl Burke has no update');
    const filter = { trainers: [KARL.id], hidden: new Set([first.key]) };
    expect(filterFeed(posts, filter, '')).toEqual(burke.slice(1));
    expect(filterCount(filter)).toBe(2);
  });

  it('searches the trainer and the horse', () => {
    const shown = filterFeed(posts, EVERY_UPDATE, 'ezz');
    expect(shown.map((one) => one.horse)).toEqual(['Ezz Al Leith']);
    expect(filterFeed(posts, EVERY_UPDATE, 'burke')).toEqual(burke);
  });

  it('does not search the words of an update, as the bar says trainers or horses', () => {
    const described = { ...post('u-4', KARL, 'Test Horse'), description: 'Lovely gallop' };
    expect(filterFeed([described], EVERY_UPDATE, 'gallop')).toEqual([]);
  });

  it('never matches a Team page key, only trainer accounts (decision 0063)', () => {
    expect(filterFeed(posts, { trainers: ['burke'] }, '')).toEqual([]);
  });
});

describe('watchedIds', () => {
  it('takes the updates our server says this person watched (seenByMe), for Unseen', () => {
    const updates = [
      { id: 'u-1', seenByMe: true },
      { id: 'u-2', seenByMe: false },
      { id: 'u-3', seenByMe: true },
    ];
    expect(watchedIds(updates)).toEqual(new Set(['u-1', 'u-3']));
    expect(watchedIds([])).toEqual(new Set());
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

describe('countToShow', () => {
  it('gives the count when loaded, 0 when it could not load, and nothing while waiting', () => {
    expect(countToShow('ready', 26)).toBe(26);
    expect(countToShow('problem', 0)).toBe(0);
    expect(countToShow('shimmer', 0)).toBeUndefined();
    expect(countToShow('quiet', 0)).toBeUndefined();
  });
});
