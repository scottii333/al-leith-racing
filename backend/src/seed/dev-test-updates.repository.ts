import { and, asc, eq, inArray, isNull, like, ne, sql } from 'drizzle-orm';
import type { Database, Transaction } from '../database/database.js';
import {
  horses,
  horseTrainers,
  profiles,
  updateComments,
  updateLikes,
  updates,
  updateMedia,
  updateViews,
} from '../database/schema/index.js';
import { horseSlug } from '../horses/horses.schemas.js';
import {
  SAMPLE_CLIPS,
  samplePosterKey,
  sampleVideoKey,
} from '../updates/sample-clips.js';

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
// `reactorEmails` (a SQL pattern such as "%@example.test") limits who likes, comments and views to the sample accounts, so real members are never given a reaction.
export async function seedDevTestUpdates(
  db: Database | Transaction,
  trainerName: string = DEV_TRAINER_NAME,
  reactorEmails?: string,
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
        .innerJoin(
          horses,
          and(eq(horses.id, horseTrainers.horseId), isNull(horses.deletedAt)),
        )
        .where(eq(horseTrainers.trainerId, trainerId))
        .orderBy(asc(horseTrainers.horseId))
    ).map((row) => row.id);
    const horseAdded = horseIds.length === 0;
    if (horseAdded) horseIds = [await addTestHorse(tx, trainerId)];

    const existing = new Set(
      (
        await tx
          .select({ key: updateMedia.mediaKey })
          .from(updateMedia)
          .where(
            inArray(
              updateMedia.mediaKey,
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
      await tx.insert(updateMedia).values({
        updateId: update!.id,
        position: 1,
        mediaKey: sampleVideoKey(clip),
        posterKey: samplePosterKey(clip),
        seconds,
        status: 'ready',
      });
      newIds.push(update!.id);
    }

    const counts = await addReactions(tx, newIds, reactorEmails);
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
async function addReactions(
  tx: Transaction,
  updateIds: string[],
  reactorEmails?: string,
) {
  const none = { likes: 0, comments: 0, views: 0 };
  if (updateIds.length === 0) return none;
  const people = await tx
    .select({ id: profiles.id })
    .from(profiles)
    .where(
      and(
        inArray(profiles.role, ['owner', 'system_admin']),
        ne(profiles.status, 'removed'),
        // A store reviewer's account never meets a member's update (R38).
        eq(profiles.isReview, false),
        reactorEmails ? like(profiles.email, reactorEmails) : undefined,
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
