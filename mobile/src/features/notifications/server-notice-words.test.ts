import type { ServerNotice } from '@/lib/api/notifications';
import { getLatestWins } from '@/lib/data/wins';

import { serverNoticeWords } from './server-notice-words';

const base = { id: 'n1', unread: true } as const;

describe('serverNoticeWords', () => {
  it('names who posted and the horse, and opens Updates', () => {
    const notice: ServerNotice = {
      ...base,
      kind: 'newPost',
      actorName: 'Karl Burke',
      horseName: 'Miss Yechance',
    };
    expect(serverNoticeWords(notice, 'en')).toEqual({
      who: 'Karl Burke',
      text: 'posted an update about Miss Yechance.',
      href: '/members/home',
    });
  });

  it('says a like and a comment in Arabic', () => {
    const liked: ServerNotice = { ...base, kind: 'postLiked', actorName: 'خديجة', horseName: 'X' };
    expect(serverNoticeWords(liked, 'ar').text).toBe('أبدى إعجابه بتحديثك عن X.');
    const comment: ServerNotice = { ...liked, kind: 'newComment' };
    expect(serverNoticeWords(comment, 'ar').text).toBe('علّق على تحديثك عن X.');
  });

  it('opens Horses for a horse added', () => {
    const notice: ServerNotice = { ...base, kind: 'horseAdded', horseName: 'Al Mubhir' };
    expect(serverNoticeWords(notice, 'en')).toMatchObject({
      who: 'Al Leith Racing',
      href: '/members/horses',
    });
  });

  it('opens a win the app holds, in the reader’s language', () => {
    const known = getLatestWins(1)[0]!;
    const win = {
      raceEn: 'The Cup',
      raceAr: 'الكأس',
      venueEn: 'Meydan',
      venueAr: 'ميدان',
      horse: 'Miss Yechance',
      slug: known.key,
    };
    const notice: ServerNotice = { ...base, kind: 'newWin', win };
    expect(serverNoticeWords(notice, 'en')).toEqual({
      who: 'Al Leith Racing',
      text: 'won the The Cup at Meydan with Miss Yechance.',
      href: `/win/${known.key}`,
    });
    expect(serverNoticeWords(notice, 'ar').text).toContain('الكأس');
  });

  it('opens Updates for a win the app does not hold yet', () => {
    const win = { raceEn: 'A', raceAr: 'A', venueEn: 'B', venueAr: 'B', horse: 'C', slug: 'new' };
    const notice: ServerNotice = { ...base, kind: 'newWin', win };
    expect(serverNoticeWords(notice, 'en').href).toBe('/members/home');
  });

  it('names the racecourse of a race day and opens Races', () => {
    const notice: ServerNotice = {
      ...base,
      kind: 'raceDay',
      raceDay: { date: '2026-12-20', venue: 'meydan' },
    };
    const words = serverNoticeWords(notice, 'en');
    expect(words.text).toContain('Meydan');
    expect(words.text).toContain('20');
    expect(words.href).toBe('/members/races');
  });
});
