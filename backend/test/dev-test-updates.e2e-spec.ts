import type { INestApplication } from '@nestjs/common';
import { and, count, eq, inArray, ne } from 'drizzle-orm';
import type { App } from 'supertest/types.js';
import type { Database, Transaction } from '../src/database/database.js';
import {
  horses,
  horseTrainers,
  profiles,
  updateComments,
  updateLikes,
  updates,
  updateMedia,
  updateViews,
} from '../src/database/schema/index.js';
import { seedDevTestUpdates } from '../src/seed/dev-test-updates.repository.js';
import { SAMPLE_CLIPS, sampleVideoKey } from '../src/updates/sample-clips.js';
import { UpdatesRepository } from '../src/updates/updates.repository.js';
import { createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

const TRAINER = 'Devseed Trainer One';

describe('The development test updates (e2e)', () => {
  let app: INestApplication<App>;
  let db: Awaited<ReturnType<typeof createTestApp>>['db'];
  let stable: Awaited<ReturnType<typeof seedStable>>;

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    stable = await seedStable(db, 'devseed');
  });
  afterAll(() => app.close());

  // Other test files count updates in the feed, so every test here is undone at the end.
  async function undone(check: (tx: Transaction) => Promise<void>) {
    const undo = new Error('undo');
    await db
      .transaction(async (tx) => {
        await check(tx);
        throw undo;
      })
      .catch((error: unknown) => {
        if (error !== undo) throw error;
      });
  }

  // The rows hanging off the sample clips, counted the same way before and after a second run.
  async function totals(tx: Transaction) {
    const sampled = tx
      .select({ id: updateMedia.updateId })
      .from(updateMedia)
      .where(
        inArray(
          updateMedia.mediaKey,
          SAMPLE_CLIPS.map(({ clip }) => sampleVideoKey(clip)),
        ),
      );
    const rows = async (
      table: typeof updateLikes | typeof updateViews | typeof updateComments,
    ) =>
      (
        await tx
          .select({ n: count() })
          .from(table)
          .where(inArray(table.updateId, sampled))
      )[0]!.n;
    return {
      updates: (await sampled).length,
      likes: await rows(updateLikes),
      comments: await rows(updateComments),
      views: await rows(updateViews),
    };
  }

  // Every owner and admin left by earlier test files reacts too, so the expected counts follow their number.
  async function ownersAndAdmins(tx: Transaction) {
    const [row] = await tx
      .select({ n: count() })
      .from(profiles)
      .where(
        and(
          inArray(profiles.role, ['owner', 'system_admin']),
          ne(profiles.status, 'removed'),
        ),
      );
    return row!.n;
  }

  it('adds one ready video update per sample clip, as the feed reads it', () =>
    undone(async (tx) => {
      const people = await ownersAndAdmins(tx);
      expect(await seedDevTestUpdates(tx, TRAINER)).toEqual({
        done: true,
        horseAdded: false,
        updates: 6,
        likes: 3 * people,
        comments: 2,
        views: 6 * people,
      });
      const owner = {
        id: stable.accounts.owner.id,
        fullName: stable.accounts.owner.fullName,
        role: 'owner' as const,
        isReview: false,
      };
      const repository = new UpdatesRepository(tx as unknown as Database);
      const feed = (await repository.feed(owner, { limit: 50 })).filter(
        (row) => row.trainerId === stable.accounts.one.id,
      );
      expect(feed).toHaveLength(6);
      expect(feed.every((row) => row.horseId === stable.horseOne.id)).toBe(
        true,
      );
      const videos = await repository.readyMedia(feed.map((row) => row.id));
      expect(videos).toHaveLength(6);
    }));

  it('adds nothing the second time', () =>
    undone(async (tx) => {
      await seedDevTestUpdates(tx, TRAINER);
      const before = await totals(tx);
      expect(before.updates).toBe(6);
      expect(await seedDevTestUpdates(tx, TRAINER)).toEqual({
        done: true,
        horseAdded: false,
        updates: 0,
        likes: 0,
        comments: 0,
        views: 0,
      });
      expect(await totals(tx)).toEqual(before);
    }));

  it('records no view by a trainer, because "Seen by" counts only owners and the admin', () =>
    undone(async (tx) => {
      await seedDevTestUpdates(tx, TRAINER);
      const [trainerViews] = await tx
        .select({ n: count() })
        .from(updateViews)
        .innerJoin(profiles, eq(profiles.id, updateViews.profileId))
        .innerJoin(updates, eq(updates.id, updateViews.updateId))
        .where(
          and(
            eq(profiles.role, 'trainer'),
            eq(updates.trainerId, stable.accounts.one.id),
          ),
        );
      expect(trainerViews!.n).toBe(0);
    }));

  it('gives a trainer with no horse one test horse they train', () =>
    undone(async (tx) => {
      await tx
        .delete(horseTrainers)
        .where(eq(horseTrainers.trainerId, stable.accounts.one.id));
      expect(await seedDevTestUpdates(tx, TRAINER)).toMatchObject({
        done: true,
        horseAdded: true,
        updates: 6,
      });
      const [horse] = await tx
        .select({ id: horses.id, slug: horses.slug })
        .from(horses)
        .innerJoin(horseTrainers, eq(horseTrainers.horseId, horses.id))
        .where(eq(horseTrainers.trainerId, stable.accounts.one.id));
      expect(horse!.slug).toBe('test-horse');
      const posted = await tx
        .select({ horseId: updates.horseId })
        .from(updates)
        .where(eq(updates.trainerId, stable.accounts.one.id));
      expect(posted).toHaveLength(6);
      expect(posted.every((row) => row.horseId === horse!.id)).toBe(true);
    }));

  it.each([
    ['no account has the name', 'Nobody Here'],
    ['the name belongs to an owner, not a trainer', 'Devseed owner'],
  ])('adds nothing when %s', (_, name) =>
    undone(async (tx) => {
      expect(await seedDevTestUpdates(tx, name)).toEqual({
        done: false,
        reason: 'no-trainer',
      });
      expect((await totals(tx)).updates).toBe(0);
    }),
  );

  it('adds nothing when two trainer accounts share the name', () =>
    undone(async (tx) => {
      await tx
        .update(profiles)
        .set({ fullName: TRAINER })
        .where(eq(profiles.id, stable.accounts.two.id));
      expect(await seedDevTestUpdates(tx, TRAINER)).toEqual({
        done: false,
        reason: 'many-trainers',
      });
      expect((await totals(tx)).updates).toBe(0);
    }));
});
