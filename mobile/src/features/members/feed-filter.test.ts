import type { FeedPost } from './feed-post';
import {
  choiceOf,
  countToShow,
  EVERY_UPDATE,
  filterCount,
  filterFeed,
  filterOf,
  meetUpdates,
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
    const filter = { trainers: [KARL.id], met: new Map([[first.key, true]]) };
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

describe('Unseen, with older pages coming in', () => {
  const seen = (id: string, seenByMe: boolean) => ({ id, seenByMe });
  const unseen = filterOf(
    { trainers: [], unseen: true },
    EVERY_UPDATE,
    [seen('u-1', true), seen('u-2', false)],
    14,
  );
  const shown = (filter: typeof unseen) => filterFeed(posts, filter, '').map((one) => one.key);

  it('hides what our server says was already watched (seenByMe)', () => {
    expect(shown(unseen)).toEqual(['u-2', 'u-3']);
  });

  it('hides the watched updates of a page that arrives later', () => {
    const later = meetUpdates(unseen, [seen('u-1', true), seen('u-2', false), seen('u-3', true)]);
    expect(shown(later)).toEqual(['u-2']);
  });

  it('keeps a video on screen that is watched while Unseen is on', () => {
    const played = meetUpdates(unseen, [seen('u-1', true), seen('u-2', true)]);
    expect(played).toBe(unseen);
    expect(shown(played)).toContain('u-2');
  });

  it('notes nothing while Unseen is off', () => {
    expect(meetUpdates(EVERY_UPDATE, [seen('u-1', true)])).toBe(EVERY_UPDATE);
  });
});

describe('the Updates filter sheet', () => {
  const updates = [{ id: 'a', seenByMe: true }];

  it('turns the choice into a filter; Unseen notes the updates loaded by then', () => {
    const chosen = filterOf({ trainers: ['burke'], unseen: false }, EVERY_UPDATE, updates, 14);
    expect(chosen).toEqual({ trainers: ['burke'] });
    const unseen = filterOf({ trainers: [], unseen: true }, EVERY_UPDATE, updates, 14);
    expect(unseen.met).toEqual(new Map([['a', true]]));
  });

  it('keeps the notes of an Unseen already on, so a playing video stays', () => {
    const earlier = { trainers: [], met: new Map([['a', false]]) };
    const again = filterOf({ trainers: [], unseen: true }, earlier, updates, 14);
    expect(again.met).toBe(earlier.met);
  });

  it('saves every trainer ticked as every trainer, and reads a filter back', () => {
    const every = filterOf(
      { trainers: ['burke', 'cintra'], unseen: false },
      EVERY_UPDATE,
      updates,
      2,
    );
    expect(every).toEqual({ trainers: [] });
    expect(choiceOf({ trainers: ['burke'], met: new Map() })).toEqual({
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

  it('never says 0 while older updates may still match', () => {
    expect(countToShow('ready', 0, true)).toBeUndefined();
    expect(countToShow('ready', 3, true)).toBe(3);
    expect(countToShow('ready', 0, false)).toBe(0);
  });
});
