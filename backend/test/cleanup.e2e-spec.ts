import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { App } from 'supertest/types.js';
import {
  daysBefore,
  READ_NOTIFICATION_DAYS,
  VISITOR_PHONE_DAYS,
} from '../src/cleanup/cleanup.rules.js';
import { runCleanUp } from '../src/cleanup/cleanup.run.js';
import type { Database } from '../src/database/database.js';
import {
  devices,
  horses,
  notifications,
  profiles,
  trainers,
  updateMedia,
  updates,
  wins,
} from '../src/database/schema/index.js';
import { daysFromToday } from './support/dates.js';
import { FakeMediaStorage } from './support/fake-media-storage.js';
import { seedStable } from './support/seed.js';
import { createTestApp } from './support/test-app.js';

// The nightly clean-up (decision 0122) on a real database, with a stand-in for the file storage.
describe('Nightly clean-up (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  let storage: FakeMediaStorage;
  const now = new Date();
  const ago = (days: number) => daysBefore(now, days);
  const run = () => runCleanUp({ db, storage }, now);

  // A file in storage; the folder ends with the id of the one it belongs to.
  const stored = (folder: string, ext = 'jpg', days = 40) => {
    const key = `${folder}/${randomUUID()}.${ext}`;
    storage.files.set(key, { bytes: 1000, contentType: 'image/jpeg' });
    storage.uploadedAt.set(key, ago(days));
    return key;
  };
  const postedVideo = async (deletedAt: Date | null) => {
    const trainer = s.accounts.one.id;
    const files = {
      mediaKey: stored(`updates/${trainer}`, 'mp4'),
      posterKey: stored(`updates/${trainer}`),
    };
    const [update] = await db
      .insert(updates)
      .values({
        trainerId: trainer,
        postedBy: trainer,
        createdAt: ago(60),
        deletedAt,
      })
      .returning();
    await db.insert(updateMedia).values({
      updateId: update!.id,
      position: 1,
      status: 'ready',
      ...files,
    });
    return { id: update!.id, ...files };
  };
  const horseWithPhoto = async (name: string, deletedAt: Date | null) => {
    const id = randomUUID();
    const photoKey = stored(`horses/${id}`);
    await db.insert(horses).values({
      id,
      slug: name.toLowerCase().replaceAll(' ', '-'),
      name,
      addedBy: s.accounts.one.id,
      photoKey,
      deletedAt,
    });
    return { id, photoKey };
  };

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'cleanup');
  });
  beforeEach(() => {
    storage = new FakeMediaStorage();
  });
  afterAll(() => app.close());

  describe('files', () => {
    it('keeps a file that any column still names', async () => {
      const owner = s.accounts.owner.id;
      await db
        .update(profiles)
        .set({ photoKey: stored(`profiles/${owner}`) })
        .where(eq(profiles.id, owner));
      await horseWithPhoto('Cleanup Kept', null);
      await postedVideo(null);
      await db
        .update(trainers)
        .set({
          photoKey: stored(`content/trainers/${s.teamOne.id}`),
          photoAltEn: 'A trainer',
          photoAltAr: 'مدرب',
        })
        .where(eq(trainers.id, s.teamOne.id));
      const winId = randomUUID();
      const photos = {
        photoKey: stored(`content/wins/${winId}`),
        photoAltEn: 'A horse',
        photoAltAr: 'حصان',
        newsPhotoKey: stored(`content/wins-news/${winId}`),
        newsPhotoAltEn: 'A horse',
        newsPhotoAltAr: 'حصان',
      };
      // Hidden, because hidden public content can always be shown again.
      await db.insert(wins).values({
        id: winId,
        slug: 'cleanup-win',
        horseId: s.publicHorse.id,
        raceDate: daysFromToday(-90),
        country: 'uae',
        raceNameEn: 'Test Stakes',
        raceNameAr: 'سباق تجريبي',
        racecourseEn: 'Meydan',
        racecourseAr: 'ميدان',
        categoryEn: 'Group 3 · UAE',
        categoryAr: 'الفئة الثالثة',
        deletedAt: ago(60),
        ...photos,
      });
      expect(storage.files.size).toBe(7);
      expect(await run()).toMatchObject({
        seen: 4,
        removed: 0,
        unused: 0,
        unusedPublic: 0,
      });
    });

    it('counts the files of an update and a horse removed over 14 days ago, not those removed later', async () => {
      await postedVideo(ago(15));
      await horseWithPhoto('Cleanup Long Gone', ago(15));
      await postedVideo(ago(13));
      await horseWithPhoto('Cleanup Just Gone', ago(13));
      expect(await run()).toMatchObject({ seen: 6, removed: 3, unused: 0 });
    });

    it('counts a file that was never posted, once it is two days old', async () => {
      stored(`updates/${s.accounts.one.id}`, 'mp4', 3);
      stored(`updates/${s.accounts.one.id}`, 'mp4', 1);
      stored(`content/wins/${randomUUID()}`, 'jpg', 3);
      expect(await run()).toMatchObject({
        seen: 2,
        removed: 0,
        unused: 1,
        unusedPublic: 1,
      });
    });
  });

  it('counts read lines and phones without an account that are older than 90 days, and no others', async () => {
    const before = await run();
    const line = { profileId: s.accounts.owner.id, kind: 'horseAdded' };
    const oldLine = ago(READ_NOTIFICATION_DAYS + 1);
    await db.insert(notifications).values([
      { ...line, horseId: s.horseOne.id, readAt: now, createdAt: oldLine },
      { ...line, horseId: s.horseTwo.id, createdAt: oldLine },
      { ...line, horseId: s.horseOne.id, readAt: now },
    ]);
    const phone = (pushToken: string, profileId: string | null, days: number) =>
      ({
        pushToken: `cleanup-${pushToken}`,
        profileId,
        platform: 'ios',
        lastSeenAt: ago(days),
      }) as const;
    await db
      .insert(devices)
      .values([
        phone('visitor-old', null, VISITOR_PHONE_DAYS + 1),
        phone('visitor-new', null, VISITOR_PHONE_DAYS - 1),
        phone('member-old', s.accounts.owner.id, VISITOR_PHONE_DAYS + 1),
      ]);
    const after = await run();
    expect(after.notifications).toBe(before.notifications + 1);
    expect(after.visitorPhones).toBe(before.visitorPhones + 1);
  });

  it('changes nothing: it only reports', async () => {
    const gone = await postedVideo(ago(40));
    stored(`updates/${s.accounts.one.id}`);
    const rows = () =>
      Promise.all([
        db.select().from(updateMedia).orderBy(updateMedia.id),
        db.select().from(horses).orderBy(horses.id),
        db.select().from(notifications).orderBy(notifications.id),
        db.select().from(devices).orderBy(devices.id),
      ]);
    const before = await rows();
    expect(await run()).toMatchObject({ removed: 2, unused: 1 });
    expect(await rows()).toEqual(before);
    expect(storage.deleted).toEqual([]);
    expect(storage.files.has(gone.mediaKey)).toBe(true);
  });
});
