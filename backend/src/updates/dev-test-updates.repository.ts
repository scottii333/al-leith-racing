import { and, asc, eq, inArray, ne, sql } from 'drizzle-orm';
import type { Database, Transaction } from '../database/database.js';
import {
  horses,
  horseTrainers,
  profiles,
  updateComments,
  updateLikes,
  updates,
  updateVideos,
  updateViews,
} from '../database/schema/index.js';
import { horseSlug } from '../horses/horses.schemas.js';

// The six free Mixkit clips the phone app already shows as samples (mobile/src/lib/data/sample-videos.ts).
export const SAMPLE_CLIPS = [
  { clip: 'groom-bridle', seconds: 20 },
  { clip: 'stable-preparing', seconds: 22 },
  { clip: 'stable-close-up', seconds: 15 },
  { clip: 'rider-preparing', seconds: 11 },
  { clip: 'bridle-sunlight', seconds: 16 },
  { clip: 'rider-stable', seconds: 11 },
] as const;

// "sample:" can never be a file our server stores, so the play-link step can tell a test clip from a real upload.
export const sampleVideoKey = (clip: string) => `sample:${clip}.mp4`;
export const samplePosterKey = (clip: string) => `sample:${clip}.jpg`;

export const DEV_TRAINER_NAME = 'Karl Burke';
export const TEST_HORSE_NAME = 'Test Horse';
const TEST_COMMENT = 'Test comment.';

// Any number: it only has to be the same for every run of this command.
const DEV_SEED_LOCK = 4_101_002;

export type DevSeedResult =
  | {
      done: true;
      horseAdded: boolean;
      updates: number;
      likes: number;
      comments: number;
      views: number;
    }
  | { done: false; reason: 'no-trainer' | 'many-trainers' };

// Each clip is used once (video_key is unique), so a clip already in the database means its update is there too.
export async function seedDevTestUpdates(
  db: Database | Transaction,
  trainerName: string = DEV_TRAINER_NAME,
): Promise<DevSeedResult> {
  return db.transaction(async (tx) => {
    // Two runs at the same moment wait for each other, so both cannot see the same clip as missing.
    await tx.execute(sql`select pg_advisory_xact_lock(${DEV_SEED_LOCK})`);
    const trainers = await tx
      .select({ id: profiles.id })
      .from(profiles)
      .where(
        and(
          eq(profiles.role, 'trainer'),
          eq(profiles.fullName, trainerName),
          ne(profiles.status, 'removed'),
        ),
      )
      .limit(2);
    if (trainers.length === 0)
      return { done: false, reason: 'no-trainer' } as const;
    if (trainers.length > 1)
      return { done: false, reason: 'many-trainers' } as const;
    const trainerId = trainers[0]!.id;

    let horseIds = (
      await tx
        .select({ id: horseTrainers.horseId })
        .from(horseTrainers)
        .where(eq(horseTrainers.trainerId, trainerId))
        .orderBy(asc(horseTrainers.horseId))
    ).map((row) => row.id);
    const horseAdded = horseIds.length === 0;
    if (horseAdded) horseIds = [await addTestHorse(tx, trainerId)];

    const existing = new Set(
      (
        await tx
          .select({ key: updateVideos.videoKey })
          .from(updateVideos)
          .where(
            inArray(
              updateVideos.videoKey,
              SAMPLE_CLIPS.map(({ clip }) => sampleVideoKey(clip)),
            ),
          )
      ).map((row) => row.key),
    );
    const missing = SAMPLE_CLIPS.filter(
      ({ clip }) => !existing.has(sampleVideoKey(clip)),
    );

    const newIds: string[] = [];
    for (const [index, { clip, seconds }] of missing.entries()) {
      const [update] = await tx
        .insert(updates)
        .values({
          trainerId,
          horseId: horseIds[index % horseIds.length]!,
          postedBy: trainerId,
        })
        .returning({ id: updates.id });
      await tx.insert(updateVideos).values({
        updateId: update!.id,
        position: 1,
        videoKey: sampleVideoKey(clip),
        posterKey: samplePosterKey(clip),
        seconds,
        status: 'ready',
      });
      newIds.push(update!.id);
    }

    const counts = await addReactions(tx, newIds);
    return {
      done: true,
      horseAdded,
      updates: newIds.length,
      ...counts,
    } as const;
  });
}

// The same two rows POST /horses writes, so the horse_trainers pair lets the trainer post about it (R4).
async function addTestHorse(tx: Transaction, trainerId: string) {
  const [horse] = await tx
    .insert(horses)
    .values({
      name: TEST_HORSE_NAME,
      slug: horseSlug(TEST_HORSE_NAME),
      addedBy: trainerId,
    })
    .returning({ id: horses.id });
  await tx.insert(horseTrainers).values({ horseId: horse!.id, trainerId });
  return horse!.id;
}

// Only owners and the admin, because R5 counts only them in "Seen by"; only on new updates, so a rerun adds nothing.
async function addReactions(tx: Transaction, updateIds: string[]) {
  const none = { likes: 0, comments: 0, views: 0 };
  if (updateIds.length === 0) return none;
  const people = await tx
    .select({ id: profiles.id })
    .from(profiles)
    .where(
      and(
        inArray(profiles.role, ['owner', 'system_admin']),
        ne(profiles.status, 'removed'),
      ),
    )
    .orderBy(asc(profiles.id));
  if (people.length === 0) return none;

  const views = updateIds.flatMap((updateId) =>
    people.map(({ id }) => ({ updateId, profileId: id })),
  );
  // Every other update is liked, so the screens show both a liked and a not-liked update.
  const likes = views.filter(
    ({ updateId }) => updateIds.indexOf(updateId) % 2 === 0,
  );
  const comments = updateIds.slice(0, 2).map((updateId) => ({
    updateId,
    profileId: people[0]!.id,
    body: TEST_COMMENT,
  }));

  await tx.insert(updateViews).values(views).onConflictDoNothing();
  await tx.insert(updateLikes).values(likes).onConflictDoNothing();
  await tx.insert(updateComments).values(comments);
  return {
    likes: likes.length,
    comments: comments.length,
    views: views.length,
  };
}
