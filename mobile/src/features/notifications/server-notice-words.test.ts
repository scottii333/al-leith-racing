import type { ServerNotice } from '@/lib/api/notifications';
import { SNAPSHOT } from '@/lib/content/snapshot';

import { tabOfList } from './notice-tab';
import { reportHref, serverNoticeWords } from './server-notice-words';

const base = { id: 'n1', unread: true } as const;
const holdsWin = (slug: string) => SNAPSHOT.wins.some((win) => win.slug === slug);

describe('serverNoticeWords', () => {
  it('names who posted and the horse, and opens Updates without the update id', () => {
    const notice: ServerNotice = {
      ...base,
      kind: 'newPost',
      actorName: 'Karl Burke',
      horseName: 'Miss Yechance',
    };
    expect(serverNoticeWords(notice, 'en', holdsWin)).toEqual({
      who: 'Karl Burke',
      text: 'posted an update about Miss Yechance.',
      href: '/members/home',
    });
  });

  it.each([
    ['newPost', 'posted an update.'],
    ['postLiked', 'liked your update.'],
    ['newComment', 'commented on your update.'],
  ] as const)('does not name a horse when the update has none (%s)', (kind, text) => {
    const notice: ServerNotice = { ...base, kind, actorName: 'Karl Burke' };
    expect(serverNoticeWords(notice, 'en', holdsWin).text).toBe(text);
  });

  it.each(['newPost', 'postLiked', 'newComment'] as const)(
    'opens the update itself from a %s notification when its id is known',
    (kind) => {
      const notice: ServerNotice = {
        ...base,
        kind,
        actorName: 'Karl Burke',
        horseName: 'Miss Yechance',
        updateId: '01900000-0000-7000-8000-0000000000a1',
      };
      expect(serverNoticeWords(notice, 'en', holdsWin).href).toBe(
        '/members/post/01900000-0000-7000-8000-0000000000a1',
      );
      expect(serverNoticeWords({ ...notice, updateId: undefined }, 'en', holdsWin).href).toBe(
        '/members/home',
      );
    },
  );

  it('says a like and a comment in Arabic', () => {
    const liked: ServerNotice = { ...base, kind: 'postLiked', actorName: 'خديجة', horseName: 'X' };
    expect(serverNoticeWords(liked, 'ar', holdsWin).text).toBe('أعجبه تحديثك عن X.');
    const comment: ServerNotice = { ...liked, kind: 'newComment' };
    expect(serverNoticeWords(comment, 'ar', holdsWin).text).toBe('علّق على تحديثك عن X.');
  });

  it('says who replied to a comment, in both languages, and opens the update', () => {
    const reply: ServerNotice = {
      ...base,
      kind: 'newReply',
      actorName: 'Karl Burke',
      updateId: '01900000-0000-7000-8000-0000000000a1',
    };
    expect(serverNoticeWords(reply, 'en', holdsWin)).toEqual({
      who: 'Karl Burke',
      text: 'replied in the comments.',
      href: '/members/post/01900000-0000-7000-8000-0000000000a1',
    });
    expect(serverNoticeWords(reply, 'ar', holdsWin).text).toBe('ردّ في التعليقات.');
    expect(serverNoticeWords({ ...reply, updateId: undefined }, 'en', holdsWin).href).toBe(
      '/members/home',
    );
  });

  it('names the trainer who added a horse, and opens that horse', () => {
    const notice: ServerNotice = {
      ...base,
      kind: 'horseAdded',
      actorName: 'Karl Burke',
      horseName: 'Al Mubhir',
      horseSlug: 'al-mubhir',
    };
    expect(serverNoticeWords(notice, 'en', holdsWin)).toEqual({
      who: 'Karl Burke',
      text: 'added Al Mubhir.',
      href: '/members/horse/al-mubhir',
    });
    expect(serverNoticeWords(notice, 'ar', holdsWin).text).toBe('أضاف Al Mubhir.');
  });

  it('opens Horses when a new horse has no link, and keeps a link to one page', () => {
    const notice: ServerNotice = { ...base, kind: 'horseAdded', horseName: 'Al Mubhir' };
    expect(serverNoticeWords(notice, 'en', holdsWin).href).toBe('/members/(horses)/horses');
    const odd: ServerNotice = { ...notice, horseSlug: '../races' };
    expect(serverNoticeWords(odd, 'en', holdsWin).href).toBe('/members/horse/..%2Fraces');
  });

  it('names the trainer, horse, race, racecourse and day of a new race, and opens Races without its id', () => {
    const notice: ServerNotice = {
      ...base,
      kind: 'raceAdded',
      actorName: 'Karl Burke',
      raceEntry: {
        race: 'Test Stakes',
        racecourse: 'Meydan',
        date: '2026-12-23',
        horse: 'Sample Star',
      },
    };
    const words = serverNoticeWords(notice, 'en', holdsWin);
    expect(words.who).toBe('Karl Burke');
    expect(words.text).toMatch(/^entered Sample Star in Test Stakes at Meydan, .*23.*\.$/);
    expect(words.href).toBe('/members/(races)/races');
    expect(serverNoticeWords(notice, 'ar', holdsWin).text).toContain('Test Stakes');
  });

  it('opens the new race itself when its id is known', () => {
    const notice: ServerNotice = {
      ...base,
      kind: 'raceAdded',
      actorName: 'Karl Burke',
      raceEntry: {
        race: 'Test Stakes',
        racecourse: 'Meydan',
        date: '2026-12-23',
        horse: 'Sample Star',
        id: '01900000-0000-7000-8000-000000000001',
      },
    };
    expect(serverNoticeWords(notice, 'en', holdsWin).href).toBe(
      '/members/race/01900000-0000-7000-8000-000000000001',
    );
  });

  it.each([
    ['update', 'reported an update.', 'أبلغ عن تحديث.'],
    ['comment', 'reported a comment.', 'أبلغ عن تعليق.'],
    ['member', 'reported an account.', 'أبلغ عن حساب.'],
  ] as const)('names who reported a %s, and opens the report', (kind, en, ar) => {
    const notice: ServerNotice = {
      ...base,
      kind: 'newReport',
      actorName: 'Khadija',
      report: { id: '01900000-0000-7000-8000-0000000000b1', kind },
    };
    expect(serverNoticeWords(notice, 'en', holdsWin)).toEqual({
      who: 'Khadija',
      text: en,
      href: '/members/admin-report/01900000-0000-7000-8000-0000000000b1',
    });
    expect(serverNoticeWords(notice, 'ar', holdsWin).text).toBe(ar);
  });

  it('opens the Account tab as a whole without the report id, so Back is not needed', () => {
    expect(tabOfList(reportHref())).toBe('(account)');
  });

  it('opens a win the app holds, in the reader’s language', () => {
    const known = SNAPSHOT.wins[0]!;
    const win = {
      raceEn: 'The Cup',
      raceAr: 'الكأس',
      venueEn: 'Meydan',
      venueAr: 'ميدان',
      horse: 'Miss Yechance',
      slug: known.slug,
    };
    const notice: ServerNotice = { ...base, kind: 'newWin', win };
    expect(serverNoticeWords(notice, 'en', holdsWin)).toEqual({
      who: 'Al Leith Racing',
      text: 'won the Cup at Meydan with Miss Yechance.',
      href: `/win/${known.slug}`,
    });
    expect(serverNoticeWords(notice, 'ar', holdsWin).text).toContain('الكأس');
    const ghaf = { ...notice, win: { ...win, raceAr: 'The Ghaf Tree Stakes' } };
    expect(serverNoticeWords(ghaf, 'ar', holdsWin).text).toContain('The Ghaf Tree Stakes');
  });

  it('opens Updates for a win the app does not hold yet', () => {
    const win = { raceEn: 'A', raceAr: 'A', venueEn: 'B', venueAr: 'B', horse: 'C', slug: 'new' };
    const notice: ServerNotice = { ...base, kind: 'newWin', win };
    expect(serverNoticeWords(notice, 'en', holdsWin).href).toBe('/members/home');
  });

  it('names the racecourse of a race day and opens Races', () => {
    const notice: ServerNotice = {
      ...base,
      kind: 'raceDay',
      raceDay: { date: '2026-12-20', venue: 'meydan' },
    };
    const words = serverNoticeWords(notice, 'en', holdsWin);
    expect(words.text).toContain('Meydan');
    expect(words.text).toContain('20');
    expect(words.href).toBe('/members/(races)/races');
  });
});
