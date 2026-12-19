import { ApiFailure, type ApiAnswer } from '@/lib/api/client';
import {
  loadNotices,
  loadUnreadCount,
  markAllRead,
  readNotices,
  readServerNotice,
  readUnreadCount,
} from '@/lib/api/notifications';

const answering = (answer: ApiAnswer) =>
  jest.fn(async (_path: string, _request?: unknown) => answer);

describe('readUnreadCount', () => {
  it('reads the count our server sends', () => {
    expect(readUnreadCount({ count: 3 })).toBe(3);
    expect(readUnreadCount({ count: 0 })).toBe(0);
  });

  it.each([
    ['no count', {}],
    ['a count in words', { count: '3' }],
    ['a negative count', { count: -1 }],
    ['a fraction', { count: 1.5 }],
    ['no object', null],
  ])('gives nothing for %s', (_name, data) => {
    expect(readUnreadCount(data)).toBeUndefined();
  });
});

describe('loadUnreadCount', () => {
  it('asks for the signed-in person’s count', async () => {
    const call = answering({ ok: true, data: { count: 4 } });
    await expect(loadUnreadCount(call)).resolves.toBe(4);
    expect(call).toHaveBeenCalledWith('/notifications/unread-count');
  });

  it('passes on a failed call', async () => {
    const call = answering({ ok: false, problem: 'signed-out' });
    await expect(loadUnreadCount(call)).rejects.toEqual(new ApiFailure('signed-out'));
  });

  it('treats an answer of the wrong shape like a busy server', async () => {
    const call = answering({ ok: true, data: { count: 'many' } });
    await expect(loadUnreadCount(call)).rejects.toEqual(new ApiFailure('unavailable'));
  });
});

const karl = { id: 'a1', fullName: 'Karl Burke' };
const UPDATE_ID = '01900000-0000-7000-8000-0000000000a1';

const post = {
  id: 'n1',
  kind: 'newPost',
  createdAt: '2026-12-16T08:00:00Z',
  readAt: null,
  actor: karl,
  update: { id: UPDATE_ID, horse: { slug: 'miss-yechance', name: 'Miss Yechance' } },
  horse: null,
  win: null,
  raceDay: null,
};

describe('readServerNotice', () => {
  it('reads an update notification', () => {
    expect(readServerNotice(post)).toEqual({
      id: 'n1',
      kind: 'newPost',
      unread: true,
      actorName: 'Karl Burke',
      horseName: 'Miss Yechance',
      updateId: UPDATE_ID,
      win: undefined,
      raceDay: undefined,
    });
  });

  it('drops an update id of the wrong shape but still shows the notification', () => {
    for (const id of ['u1', '../races', 42, null]) {
      const odd = { ...post, update: { ...post.update, id } };
      expect(readServerNotice(odd)).toMatchObject({ kind: 'newPost', updateId: undefined });
    }
  });

  it('keeps no horse link for an update, whose horse is not the one added', () => {
    expect(readServerNotice(post)?.horseSlug).toBeUndefined();
  });

  it('reads a reply, which needs no horse, and drops one with no writer', () => {
    const reply = { ...post, kind: 'newReply', update: { id: UPDATE_ID, horse: null } };
    expect(readServerNotice(reply)).toMatchObject({
      kind: 'newReply',
      actorName: 'Karl Burke',
      horseName: undefined,
      updateId: UPDATE_ID,
    });
    expect(readServerNotice({ ...reply, actor: null })).toBeUndefined();
  });

  it('knows a read one', () => {
    expect(readServerNotice({ ...post, readAt: '2026-12-16T09:00:00Z' })?.unread).toBe(false);
  });

  it('reads a horse, a win and a race day', () => {
    const horse = {
      ...post,
      kind: 'horseAdded',
      update: null,
      horse: { slug: 'al-mubhir', name: 'Al Mubhir' },
    };
    expect(readServerNotice(horse)).toMatchObject({
      horseName: 'Al Mubhir',
      horseSlug: 'al-mubhir',
    });
    const win = {
      ...post,
      kind: 'newWin',
      actor: null,
      update: null,
      win: {
        slug: 'w1',
        raceNameEn: 'Cup',
        raceNameAr: 'كأس',
        racecourseEn: 'Meydan',
        racecourseAr: 'ميدان',
        horseName: 'Miss Yechance',
      },
    };
    expect(readServerNotice(win)?.win?.raceAr).toBe('كأس');
    const day = {
      ...post,
      kind: 'raceDay',
      raceDay: { id: 'd1', raceDate: '2026-12-20', venue: 'meydan' },
    };
    expect(readServerNotice(day)?.raceDay).toEqual({ date: '2026-12-20', venue: 'meydan' });
  });

  it("reads a trainer's new race with its horse", () => {
    const race = {
      ...post,
      kind: 'raceAdded',
      update: null,
      raceEntry: {
        id: 'r1',
        raceName: 'Test Stakes',
        racecourse: 'Meydan',
        raceDate: '2026-12-23',
        horse: { slug: 'sample-star', name: 'Sample Star' },
      },
    };
    expect(readServerNotice(race)).toMatchObject({
      kind: 'raceAdded',
      actorName: 'Karl Burke',
      raceEntry: {
        race: 'Test Stakes',
        racecourse: 'Meydan',
        date: '2026-12-23',
        horse: 'Sample Star',
        id: 'r1',
      },
    });
  });

  it('still shows a new race whose id is missing, without a link to it', () => {
    const race = {
      ...post,
      kind: 'raceAdded',
      update: null,
      raceEntry: {
        raceName: 'Test Stakes',
        racecourse: 'Meydan',
        raceDate: '2026-12-23',
        horse: { name: 'Sample Star' },
      },
    };
    expect(readServerNotice(race)?.raceEntry).toMatchObject({ race: 'Test Stakes', id: undefined });
  });

  it.each([
    ['an unknown kind', { ...post, kind: 'poke' }],
    ['no id', { ...post, id: undefined }],
    ['an update without who posted it', { ...post, actor: null }],
    ['a win without its race', { ...post, kind: 'newWin', win: { slug: 'w1' } }],
    ['a race day without its date', { ...post, kind: 'raceDay', raceDay: { venue: 'meydan' } }],
    ['a new race without its horse', { ...post, kind: 'raceAdded', raceEntry: { raceName: 'X' } }],
    ['no object', 'n1'],
  ])('leaves out %s', (_name, row) => {
    expect(readServerNotice(row)).toBeUndefined();
  });
});

describe('readNotices', () => {
  it('keeps the good rows, so one bad row never blanks the list', () => {
    const notices = readNotices({ items: [post, { kind: 'poke' }], next: null });
    expect(notices?.map((notice) => notice.id)).toEqual(['n1']);
  });

  it('gives nothing when the answer is not a page', () => {
    expect(readNotices([post])).toBeUndefined();
    expect(readNotices(null)).toBeUndefined();
  });
});

describe('loadNotices', () => {
  it('asks for the newest page', async () => {
    const call = answering({ ok: true, data: { items: [post], next: null } });
    await expect(loadNotices(call)).resolves.toHaveLength(1);
    expect(call).toHaveBeenCalledWith('/notifications?limit=50');
  });

  it('passes on a failed call', async () => {
    const call = answering({ ok: false, problem: 'unavailable' });
    await expect(loadNotices(call)).rejects.toEqual(new ApiFailure('unavailable'));
  });

  it('treats an answer of the wrong shape like a busy server', async () => {
    const call = answering({ ok: true, data: { count: 3 } });
    await expect(loadNotices(call)).rejects.toEqual(new ApiFailure('unavailable'));
  });
});

describe('markAllRead', () => {
  it('tells our server everything has been seen', async () => {
    const call = answering({ ok: true, data: null });
    await expect(markAllRead(call)).resolves.toBe(true);
    expect(call).toHaveBeenCalledWith('/notifications/read-all', { post: {} });
  });

  it('says no when the call fails, so the next visit tries again', async () => {
    await expect(markAllRead(answering({ ok: false, problem: 'network' }))).resolves.toBe(false);
  });
});
