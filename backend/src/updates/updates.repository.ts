import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  asc,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  lt,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import { recordAudit } from '../audit/audit.repository.js';
import { notifyUpdateTrainer } from '../notifications/notifications.repository.js';
import { ownTrainerOnly, type Member } from '../auth/member.js';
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
import type { Feed, LikersPage } from './updates.schemas.js';

export type NewUpdate = {
  description?: string | undefined;
  feeling?: string | undefined;
  horseId?: string | undefined;
  media: {
    key: string;
    kind: 'photo' | 'video';
    seconds?: number | undefined;
  }[];
};

// The app shows "99+" past this, so counting further would be wasted work.
export const UNSEEN_COUNT_CAP = 100;

// Hidden, not deleted, and written in the admin record in the same step (decision 2).
// Takes the caller's transaction, so closing a report can hide the update in its own step (decision 0075).
export async function hideUpdate(
  tx: Transaction,
  actorId: string,
  id: string,
): Promise<boolean> {
  const [row] = await tx
    .update(updates)
    .set({ deletedAt: sql`now()` })
    .where(and(eq(updates.id, id), isNull(updates.deletedAt)))
    .returning({ id: updates.id });
  if (!row) return false;
  await recordAudit(tx, {
    actorId,
    action: 'hide',
    targetTable: 'updates',
    targetId: id,
  });
  return true;
}

// The horse is joined only while it is not removed; an update with a horse that is gone is hidden (decision 0077),
// but an update that was never about a horse stays (decision 0085).
const shownHorse = and(
  eq(horses.id, updates.horseId),
  isNull(horses.deletedAt),
);
const horseShownOrNone = or(isNull(updates.horseId), isNotNull(horses.id));

@Injectable()
export class UpdatesRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // R3 in the query: another trainer's update is simply not found. Removed updates are never shown, nor those of a removed horse (see shownHorse).
  private visibleTo(member: Member): SQL | undefined {
    const own = ownTrainerOnly(member);
    return and(
      isNull(updates.deletedAt),
      horseShownOrNone,
      own ? eq(updates.trainerId, own) : undefined,
    );
  }

  // Counts come from the same query, never one query per update.
  private selectUpdates(member: Member) {
    return this.db
      .select({
        id: updates.id,
        createdAt: updates.createdAt,
        editedAt: updates.editedAt,
        trainerId: updates.trainerId,
        trainerName: profiles.fullName,
        trainerPhotoKey: profiles.photoKey,
        description: updates.description,
        feeling: updates.feeling,
        horseId: horses.id,
        horseSlug: horses.slug,
        horseName: horses.name,
        likeCount: sql<number>`(select count(*)::int from ${updateLikes} where ${updateLikes.updateId} = ${updates.id})`,
        // Replies count too, but not under a removed comment (decision 0086).
        commentCount: sql<number>`(select count(*)::int from ${updateComments} as counted left join ${updateComments} as counted_parent on counted_parent.id = counted.parent_id where counted.update_id = ${updates.id} and counted.deleted_at is null and counted_parent.deleted_at is null)`,
        likedByMe: sql<boolean>`exists (select 1 from ${updateLikes} where ${updateLikes.updateId} = ${updates.id} and ${updateLikes.profileId} = ${member.id})`,
        // A trainer's watch is never stored (R5), so for a trainer this is always false.
        seenByMe: sql<boolean>`exists (select 1 from ${updateViews} where ${updateViews.updateId} = ${updates.id} and ${updateViews.profileId} = ${member.id})`,
      })
      .from(updates)
      .innerJoin(profiles, eq(profiles.id, updates.trainerId))
      .leftJoin(horses, shownHorse);
  }

  // Newest first, one row more than asked to tell if there is a next page.
  // The trainer filter adds to R3, never replaces it: a trainer asking for another trainer gets nothing.
  feed(member: Member, query: Feed) {
    return this.selectUpdates(member)
      .where(
        and(
          this.visibleTo(member),
          query.trainerId ? eq(updates.trainerId, query.trainerId) : undefined,
          query.after ? lt(updates.id, query.after) : undefined,
        ),
      )
      .orderBy(desc(updates.id))
      .limit(query.limit + 1);
  }

  async find(member: Member, id: string) {
    const [row] = await this.selectUpdates(member).where(
      and(eq(updates.id, id), this.visibleTo(member)),
    );
    return row;
  }

  // Updates posted after the member last opened Updates, or all of them if they never have.
  async unseenCount(member: Member): Promise<number> {
    const seenAt = this.db
      .select({ at: profiles.updatesSeenAt })
      .from(profiles)
      .where(eq(profiles.id, member.id));
    const unseen = this.db
      .select({ id: updates.id })
      .from(updates)
      .leftJoin(horses, shownHorse)
      .where(
        and(
          this.visibleTo(member),
          sql`${updates.createdAt} > coalesce((${seenAt}), '-infinity')`,
        ),
      )
      .limit(UNSEEN_COUNT_CAP)
      .as('unseen');
    const [row] = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(unseen);
    return row!.count;
  }

  async markSeen(member: Member) {
    await this.db
      .update(profiles)
      .set({ updatesSeenAt: sql`now()` })
      .where(eq(profiles.id, member.id));
  }

  // Only finished files are shown. The file names stay on the server: the service turns them into links.
  readyMedia(updateIds: string[]) {
    if (updateIds.length === 0) return Promise.resolve([]);
    return this.db
      .select({
        updateId: updateMedia.updateId,
        id: updateMedia.id,
        position: updateMedia.position,
        kind: updateMedia.kind,
        seconds: updateMedia.seconds,
        mediaKey: updateMedia.mediaKey,
        posterKey: updateMedia.posterKey,
      })
      .from(updateMedia)
      .where(
        and(
          inArray(updateMedia.updateId, updateIds),
          eq(updateMedia.status, 'ready'),
        ),
      )
      .orderBy(asc(updateMedia.position));
  }

  // A trainer posts only about a horse they train that is not removed (R4); the database checks it again.
  async ownsHorse(trainerId: string, horseId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ id: horses.id })
      .from(horseTrainers)
      .innerJoin(horses, eq(horses.id, horseTrainers.horseId))
      .where(
        and(
          eq(horseTrainers.horseId, horseId),
          eq(horseTrainers.trainerId, trainerId),
          isNull(horses.deletedAt),
        ),
      );
    return Boolean(row);
  }

  // The update and its files are saved together, so an update never exists without them.
  create(member: Member, input: NewUpdate): Promise<{ id: string }> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .insert(updates)
        .values({
          trainerId: member.id,
          postedBy: member.id,
          horseId: input.horseId ?? null,
          description: input.description ?? null,
          feeling: input.feeling ?? null,
        })
        .returning({ id: updates.id });
      await tx.insert(updateMedia).values(
        input.media.map((file, index) => ({
          updateId: row!.id,
          position: index + 1,
          kind: file.kind,
          mediaKey: file.key,
          seconds: file.kind === 'video' ? (file.seconds ?? null) : null,
          status: 'ready',
        })),
      );
      return { id: row!.id };
    });
  }

  hide(member: Member, id: string): Promise<boolean> {
    return this.db.transaction((tx) => hideUpdate(tx, member.id, id));
  }

  // Hidden rows are kept so the admin can undo a mistake (database.md, section 8).
  restore(member: Member, id: string): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(updates)
        .set({ deletedAt: null })
        .where(and(eq(updates.id, id), isNotNull(updates.deletedAt)))
        .returning({ id: updates.id });
      if (!row) return false;
      await recordAudit(tx, {
        actorId: member.id,
        action: 'restore',
        targetTable: 'updates',
        targetId: id,
      });
      return true;
    });
  }

  // R6: liking twice is the same as liking once, so a double tap never fails or notifies twice.
  like(updateId: string, profileId: string): Promise<void> {
    return this.db.transaction(async (tx) => {
      const added = await tx
        .insert(updateLikes)
        .values({ updateId, profileId })
        .onConflictDoNothing()
        .returning({ updateId: updateLikes.updateId });
      if (added.length > 0)
        await notifyUpdateTrainer(tx, 'postLiked', updateId, profileId);
    });
  }

  async unlike(updateId: string, profileId: string): Promise<void> {
    await this.db
      .delete(updateLikes)
      .where(
        and(
          eq(updateLikes.updateId, updateId),
          eq(updateLikes.profileId, profileId),
        ),
      );
  }

  // Newest first, one row more than asked to tell if there is a next page. The time is cut to the
  // millisecond so the cursor the phone sends back matches the order exactly.
  likers(updateId: string, page: LikersPage) {
    const likedAt = sql<Date>`date_trunc('milliseconds', ${updateLikes.createdAt})`;
    return this.db
      .select({
        id: profiles.id,
        fullName: profiles.fullName,
        photoKey: profiles.photoKey,
        role: profiles.role,
        likedAt: likedAt.mapWith(updateLikes.createdAt),
      })
      .from(updateLikes)
      .innerJoin(profiles, eq(profiles.id, updateLikes.profileId))
      .where(
        and(
          eq(updateLikes.updateId, updateId),
          page.after
            ? sql`(${likedAt}, ${updateLikes.profileId}) < (${page.after.at}::timestamptz, ${page.after.id}::uuid)`
            : undefined,
        ),
      )
      .orderBy(desc(likedAt), desc(updateLikes.profileId))
      .limit(page.limit + 1);
  }

  // R5: one row per person; watching again only moves the time.
  async recordView(updateId: string, profileId: string): Promise<void> {
    await this.db
      .insert(updateViews)
      .values({ updateId, profileId })
      .onConflictDoUpdate({
        target: [updateViews.updateId, updateViews.profileId],
        set: { lastSeenAt: sql`now()` },
      });
  }

  // Bounded by the number of owners and admins, so it comes in one answer.
  viewers(updateId: string) {
    return this.db
      .select({
        id: profiles.id,
        fullName: profiles.fullName,
        photoKey: profiles.photoKey,
        lastSeenAt: updateViews.lastSeenAt,
      })
      .from(updateViews)
      .innerJoin(profiles, eq(profiles.id, updateViews.profileId))
      .where(eq(updateViews.updateId, updateId))
      .orderBy(desc(updateViews.lastSeenAt));
  }
}
