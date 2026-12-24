import { loadNotices } from '@/lib/api/notifications';
import { loadUnreadCount, markAllRead } from '@/lib/api/notifications-unread';

import choices from '../../../../../backend/samples/choices.json';
import samples from '../../../../../backend/samples/notifications.json';

import { sampleBook, sampleId } from './sample-book';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const { ask, unread } = sampleBook(samples);

const line = (n: number, kind: string, rest: object) => ({
  id: sampleId(n),
  kind,
  unread: true,
  ...rest,
});
const onUpdate = { horseName: 'Full Star', updateId: sampleId(21) };

describe('notifications, as our server answers them', () => {
  it('reads a line of every kind our server has', async () => {
    const notices = await ask('the notifications', ({ call }) => loadNotices(call));
    expect(notices).toEqual([
      line(209, 'newReport', {
        actorName: 'Olivia Owner',
        report: { id: sampleId(91), kind: 'update' },
      }),
      line(208, 'raceAdded', {
        actorName: 'Thomas Trainer',
        raceEntry: {
          id: sampleId(61),
          race: 'The Sample Cup',
          racecourse: 'Meydan',
          date: '2026-06-20',
          horse: 'Full Star',
        },
      }),
      line(207, 'raceDay', { raceDay: { date: '2026-06-19', venue: 'jebelali' } }),
      line(206, 'newWin', {
        win: {
          raceEn: 'The Sample Cup',
          raceAr: 'كأس العينة',
          venueEn: 'Meydan',
          venueAr: 'ميدان',
          horse: 'Public Star',
          slug: 'public-star-2026-02-14',
        },
      }),
      line(205, 'horseAdded', {
        actorName: 'Thomas Trainer',
        horseName: 'Full Star',
        horseSlug: 'full-star',
      }),
      line(204, 'newReply', { actorName: 'Tara Trainer', ...onUpdate }),
      line(203, 'newComment', { actorName: 'Olivia Owner', ...onUpdate }),
      line(202, 'postLiked', {
        actorName: 'Olivia Owner',
        updateId: sampleId(22),
        unread: false,
      }),
      line(201, 'newPost', { actorName: 'Thomas Trainer', ...onUpdate, unread: false }),
    ]);
    const kinds = new Set<string>(notices.map((notice) => notice.kind));
    expect(kinds).toEqual(new Set(choices.notificationKinds));
  });

  it('reads how many are unread', async () => {
    await expect(ask('how many are unread', ({ call }) => loadUnreadCount(call))).resolves.toBe(7);
  });

  it('marks them all as read', async () => {
    await expect(ask('read all', ({ call }) => markAllRead(call))).resolves.toBe(true);
  });
});

it('reads every sample', () => expect(unread()).toEqual([]));
