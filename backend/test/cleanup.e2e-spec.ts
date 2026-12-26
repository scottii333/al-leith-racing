import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { eq, inArray } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { letGo } from '../src/cleanup/cleanup.repository.js';
import {
  BRING_BACK_DAYS,
  daysBefore,
  READ_NOTIFICATION_DAYS,
  VISITOR_PHONE_DAYS,
} from '../src/cleanup/cleanup.rules.js';
import { runCleanUp } from '../src/cleanup/cleanup.run.js';
import type { Database } from '../src/database/database.js';
import {
  auditLog,
  devices,
  horses,
  notifications,
  profiles,
  reports,
  trainers,
  updateMedia,
  updates,
  wins,
} from '../src/database/schema/index.js';
import { daysFromToday } from './support/dates.js';
import { FakeMediaStorage } from './support/fake-media-storage.js';
import { FakePushSender } from './support/fake-push-sender.js';
import { seedStable } from './support/seed.js';
import { as, createTestApp } from './support/test-app.js';

// The nightly clean-up (decision 0122) on a real database, with a stand-in for the file storage.
describe('Nightly clean-up (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  let storage: FakeMediaStorage;
  let push: FakePushSender;
  const now = new Date();
  const ago = (days: number) => daysBefore(now, days);
  const run = (deletes = false) =>
    runCleanUp({ db, storage, push, deletes }, now);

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
    push = new FakePushSender();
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

  describe('when deleting is turned on', () => {
    const restore = (path: string) =>
      request(app.getHttpServer())
        .post(`${path}/restore`)
        .set(as(s.token.admin));
    const mediaOf = async (updateId: string) =>
      (
        await db
          .select()
          .from(updateMedia)
          .where(eq(updateMedia.updateId, updateId))
      )[0]!;

    it('deletes the files nobody needs and keeps every other one', async () => {
      const shown = await postedVideo(null);
      const recent = await postedVideo(ago(13));
      const old = await postedVideo(ago(15));
      const neverPosted = stored(`updates/${s.accounts.one.id}`, 'mp4');
      const publicPhoto = stored(`content/wins/${randomUUID()}`);
      expect(await run(true)).toMatchObject({
        deletes: true,
        seen: 7,
        removed: 2,
        unused: 1,
        unusedPublic: 1,
      });
      expect(storage.deleted.sort()).toEqual(
        [old.mediaKey, old.posterKey, neverPosted].sort(),
      );
      expect([...storage.files.keys()].sort()).toEqual(
        [
          shown.mediaKey,
          shown.posterKey,
          recent.mediaKey,
          recent.posterKey,
          publicPhoto,
        ].sort(),
      );
      // The next night there is nothing left to do.
      expect(await run(true)).toMatchObject({ removed: 0, unused: 0 });
    });

    it('refuses to bring back an update whose files are gone, and leaves it hidden', async () => {
      const update = await postedVideo(ago(15));
      await run(true);
      const refused = await restore(`/updates/${update.id}`).expect(409);
      expect(refused.body.message).toBe(
        'The photos and videos of this update were deleted, so it cannot be brought back',
      );
      const [row] = await db
        .select()
        .from(updates)
        .where(eq(updates.id, update.id));
      expect(row!.deletedAt).not.toBeNull();
      const record = await db
        .select()
        .from(auditLog)
        .where(eq(auditLog.targetId, update.id));
      expect(record).toEqual([]);
    });

    it('still brings back an update removed 13 days ago, with its files', async () => {
      const update = await postedVideo(ago(13));
      await run(true);
      await restore(`/updates/${update.id}`).expect(204);
      expect((await mediaOf(update.id)).status).toBe('ready');
      expect(storage.files.has(update.mediaKey)).toBe(true);
    });

    it('brings a horse back without its photo, because its races and wins still matter', async () => {
      const horse = await horseWithPhoto('Cleanup Returning', ago(15));
      await run(true);
      expect(storage.deleted).toEqual([horse.photoKey]);
      await restore(`/horses/${horse.id}`).expect(204);
      const [row] = await db
        .select()
        .from(horses)
        .where(eq(horses.id, horse.id));
      expect(row).toMatchObject({ deletedAt: null, photoKey: null });
    });

    it('keeps the files of an update that is brought back while the run is busy', async () => {
      const update = await postedVideo(ago(15));
      const list = storage.list.bind(storage);
      let listed = 0;
      // The admin brings it back after the files were listed.
      storage.list = async (prefix) => {
        const files = await list(prefix);
        if (++listed === 4)
          await db
            .update(updates)
            .set({ deletedAt: null })
            .where(eq(updates.id, update.id));
        return files;
      };
      expect(await run(true)).toMatchObject({ removed: 0 });
      expect(storage.deleted).toEqual([]);
      expect((await mediaOf(update.id)).status).toBe('ready');
    });

    it('takes nothing from an update that is no longer removed by the time it lets the files go', async () => {
      const back = await postedVideo(null);
      const gone = await postedVideo(ago(15));
      await letGo(
        db,
        [back.mediaKey, back.posterKey, gone.posterKey],
        ago(BRING_BACK_DAYS),
      );
      expect((await mediaOf(back.id)).status).toBe('ready');
      expect((await mediaOf(gone.id)).status).toBe('failed');
    });

    describe('with a report about the update', () => {
      const report = async (updateId: string) => {
        const [row] = await db
          .insert(reports)
          .values({
            reporterId: s.accounts.owner.id,
            kind: 'update',
            updateId,
            reason: 'spam',
          })
          .returning({ id: reports.id });
        return row!.id;
      };
      // Closed through the address the admin uses.
      const close = (id: string) =>
        request(app.getHttpServer())
          .post(`/reports/${id}/close`)
          .set(as(s.token.admin))
          .send({ action: 'no_action' });

      // The other removed post stands for one the reported file was moved into.
      it('keeps every removed file of the trainer until the report is closed', async () => {
        const reported = await postedVideo(ago(40));
        const other = await postedVideo(ago(40));
        const id = await report(reported.id);
        expect(await run()).toMatchObject({ removed: 0, unused: 0 });
        expect(await run(true)).toMatchObject({ removed: 0, unused: 0 });
        expect(storage.deleted).toEqual([]);
        expect((await mediaOf(reported.id)).status).toBe('ready');
        expect((await mediaOf(other.id)).status).toBe('ready');
        await close(id).expect(200);
        expect(await run(true)).toMatchObject({ removed: 4, unused: 0 });
        expect(storage.files.size).toBe(0);
      });

      it('keeps a photo the trainer edited out until the report is closed', async () => {
        const update = await postedVideo(null);
        const id = await report(update.id);
        const kept = stored(`updates/${s.accounts.one.id}`);
        const [row] = await db
          .insert(updateMedia)
          .values({
            updateId: update.id,
            position: 2,
            kind: 'photo',
            status: 'ready',
            mediaKey: kept,
          })
          .returning({ id: updateMedia.id });
        await request(app.getHttpServer())
          .patch(`/updates/${update.id}`)
          .set(as(s.token.one))
          .send({
            horseId: null,
            feeling: null,
            description: null,
            media: [{ id: row!.id }],
          })
          .expect(200);
        expect(await run()).toMatchObject({ removed: 0, unused: 0 });
        expect(await run(true)).toMatchObject({ removed: 0, unused: 0 });
        expect(storage.deleted).toEqual([]);
        await close(id).expect(200);
        expect(await run(true)).toMatchObject({ removed: 0, unused: 2 });
        expect([...storage.files.keys()]).toEqual([kept]);
      });

      it('takes nothing when the report arrives while the run is busy', async () => {
        const update = await postedVideo(null);
        const gone = await postedVideo(ago(40));
        const editedOut = stored(`updates/${s.accounts.one.id}`);
        const transaction = db.transaction.bind(db);
        const ids: string[] = [];
        // The files are let go in the first transaction, after the plan was made.
        const spy = vi
          .spyOn(db, 'transaction')
          .mockImplementationOnce(async (work) => {
            ids.push(await report(update.id), await report(gone.id));
            return transaction(work);
          });
        expect(await run(true)).toMatchObject({ removed: 0, unused: 0 });
        spy.mockRestore();
        expect(storage.deleted).toEqual([]);
        expect(storage.files.has(editedOut)).toBe(true);
        expect((await mediaOf(gone.id)).status).toBe('ready');
        for (const id of ids) await close(id).expect(200);
      });

      it('takes nothing of a trainer when a report about another post arrives while the run is busy', async () => {
        const update = await postedVideo(null);
        await postedVideo(ago(40));
        const transaction = db.transaction.bind(db);
        let id = '';
        const spy = vi
          .spyOn(db, 'transaction')
          .mockImplementationOnce(async (work) => {
            id = await report(update.id);
            return transaction(work);
          });
        expect(await run(true)).toMatchObject({ removed: 0, unused: 0 });
        spy.mockRestore();
        expect(storage.deleted).toEqual([]);
        await close(id).expect(200);
      });
    });

    it('stops when the storage says no, never brings such an update back, and finishes the next night', async () => {
      const update = await postedVideo(ago(15));
      storage.failDeleting = true;
      await expect(run(true)).rejects.toThrow('Storage is down');
      expect(storage.files.has(update.mediaKey)).toBe(true);
      await restore(`/updates/${update.id}`).expect(409);
      storage.failDeleting = false;
      expect(await run(true)).toMatchObject({ removed: 0, unused: 2 });
      expect(storage.files.size).toBe(0);
    });

    it('deletes read lines and phones without an account older than 90 days, and forgets those phones at the push service', async () => {
      const line = { profileId: s.accounts.owner.id, kind: 'horseAdded' };
      const oldLine = ago(READ_NOTIFICATION_DAYS + 1);
      const lines = await db
        .insert(notifications)
        .values([
          { ...line, horseId: s.horseOne.id, readAt: now, createdAt: oldLine },
          { ...line, horseId: s.horseTwo.id, createdAt: oldLine },
          { ...line, horseId: s.horseOne.id, readAt: now },
        ])
        .returning({ id: notifications.id });
      const phone = (name: string, profileId: string | null, days: number) =>
        ({
          pushToken: `cleanup-on-${name}`,
          snsEndpoint: `endpoint:${name}`,
          profileId,
          platform: 'ios',
          lastSeenAt: ago(days),
        }) as const;
      const phones = await db
        .insert(devices)
        .values([
          phone('old', null, VISITOR_PHONE_DAYS + 1),
          phone('new', null, VISITOR_PHONE_DAYS - 1),
          phone('member', s.accounts.owner.id, VISITOR_PHONE_DAYS + 1),
        ])
        .returning({ id: devices.id });
      const counts = await run(true);
      expect(counts.notifications).toBeGreaterThanOrEqual(1);
      expect(counts.visitorPhones).toBeGreaterThanOrEqual(1);
      const left = <T extends { id: string }>(rows: T[]) =>
        rows.map(({ id }) => id).sort();
      expect(
        left(
          await db
            .select({ id: notifications.id })
            .from(notifications)
            .where(inArray(notifications.id, left(lines))),
        ),
      ).toEqual([lines[1]!.id, lines[2]!.id].sort());
      expect(
        left(
          await db
            .select({ id: devices.id })
            .from(devices)
            .where(inArray(devices.id, left(phones))),
        ),
      ).toEqual([phones[1]!.id, phones[2]!.id].sort());
      expect(push.forgotten).toContain('endpoint:old');
      expect(push.forgotten).not.toContain('endpoint:new');
      expect(push.forgotten).not.toContain('endpoint:member');
    });
  });
});
