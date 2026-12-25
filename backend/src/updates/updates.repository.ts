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
  sql,
} from 'drizzle-orm';
import { recordAudit } from '../audit/audit.repository.js';
import { isNewUpdateStillTold } from '../notifications/flood-limit.js';
import {
  notifyOwnersAndAdmin,
  notifyUpdateTrainer,
} from '../notifications/notifications.repository.js';
import type { Member } from '../auth/member.js';
import { madeInGroupOf } from '../auth/member-visibility.js';
import type { Database, Transaction } from '../database/database.js';
import {
  horses,
  profiles,
  updateComments,
  updateLikes,
  updates,
  updateMedia,
  updateViews,
} from '../database/schema/index.js';
import { trainsHorse } from '../horses/horse-visibility.js';
import { updateVisibleTo } from './update-visibility.js';
import type { Feed, LikersPage, ViewersPage } from './updates.schemas.js';

export type NewUpdate = {
  description?: string | undefined;
  feeling?: string | undefined;
  horseId?: string | undefined;
  clientId?: string | undefined;
  media: {
    key: string;
    kind: 'photo' | 'video';
    seconds?: number | undefined;
  }[];
};

// 'files-gone': the nightly clean-up deleted its photos or videos.
export type RestoreResult = 'restored' | 'not-found' | 'files-gone';

// The app shows "99+" past this, so counting further would be wasted work.
const UNSEEN_COUNT_CAP = 100;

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

// The horse is joined only while it is not removed, so an update of a removed horse stays (decision 0091)
// but names no horse.
const shownHorse = and(
  eq(horses.id, updates.horseId),
  isNull(horses.deletedAt),
);

@Injectable()
export class UpdatesRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // Counts come from the same query, never one query per update, and hold only the people the member may see (R38).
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
        likeCount: sql<number>`(select count(*)::int from ${updateLikes} where ${updateLikes.updateId} = ${updates.id} and ${madeInGroupOf(member, updateLikes.profileId)})`,
        // Replies count too, but not under a removed comment (decision 0086).
        commentCount: sql<number>`(select count(*)::int from ${updateComments} as counted left join ${updateComments} as counted_parent on counted_parent.id = counted.parent_id where counted.update_id = ${updates.id} and counted.deleted_at is null and counted_parent.deleted_at is null and ${madeInGroupOf(member, sql`counted.profile_id`)})`,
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
          updateVisibleTo(member),
          query.trainerId ? eq(updates.trainerId, query.trainerId) : undefined,
          query.after ? lt(updates.id, query.after) : undefined,
        ),
      )
      .orderBy(desc(updates.id))
      .limit(query.limit + 1);
  }

  async find(member: Member, id: string) {
    const [row] = await this.selectUpdates(member).where(
      and(eq(updates.id, id), updateVisibleTo(member)),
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
          updateVisibleTo(member),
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

  ownsHorse(trainerId: string, horseId: string): Promise<boolean> {
    return trainsHorse(this.db, trainerId, horseId);
  }

  // The update the same trainer already saved with this client id, if any (issue V06).
  async findByClientId(
    profileId: string,
    clientId: string,
  ): Promise<{ id: string } | undefined> {
    const [row] = await this.db
      .select({ id: updates.id })
      .from(updates)
      .where(
        and(eq(updates.postedBy, profileId), eq(updates.clientId, clientId)),
      );
    return row;
  }

  // The update, its files and its notifications are saved together, so none of them exists without the others.
  // A client id that is already saved (two sends at once) saves nothing, tells nobody and returns the first update.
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
          clientId: input.clientId ?? null,
        })
        .onConflictDoNothing({ target: [updates.postedBy, updates.clientId] })
        .returning({ id: updates.id });
      if (!row) return (await this.findByClientId(member.id, input.clientId!))!;
      await tx.insert(updateMedia).values(
        input.media.map((file, index) => ({
          updateId: row.id,
          position: index + 1,
          kind: file.kind,
          mediaKey: file.key,
          seconds: file.kind === 'video' ? (file.seconds ?? null) : null,
          status: 'ready',
        })),
      );
      if (await isNewUpdateStillTold(tx, member.id))
        await notifyOwnersAndAdmin(tx, {
          kind: 'newPost',
          updateId: row.id,
          actorId: member.id,
        });
      return { id: row.id };
    });
  }

  hide(member: Member, id: string): Promise<boolean> {
    return this.db.transaction((tx) => hideUpdate(tx, member.id, id));
  }

  // Hidden rows are kept so the admin can undo a mistake (database.md, section 8).
  restore(member: Member, id: string): Promise<RestoreResult> {
    return this.db.transaction(async (tx) => {
      // Locked first, so the nightly clean-up cannot take the files between the check and the restore (decision 0122).
      const [row] = await tx
        .select({ id: updates.id })
        .from(updates)
        .where(and(eq(updates.id, id), isNotNull(updates.deletedAt)))
        .for('update');
      if (!row) return 'not-found';
      const [gone] = await tx
        .select({ id: updateMedia.id })
        .from(updateMedia)
        .where(
          and(eq(updateMedia.updateId, id), eq(updateMedia.status, 'failed')),
        )
        .limit(1);
      if (gone) return 'files-gone';
      await tx
        .update(updates)
        .set({ deletedAt: null })
        .where(eq(updates.id, id));
      await recordAudit(tx, {
        actorId: member.id,
        action: 'restore',
        targetTable: 'updates',
        targetId: id,
      });
      return 'restored';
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
  likers(member: Member, updateId: string, page: LikersPage) {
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
          madeInGroupOf(member, updateLikes.profileId),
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

  // Newest first, one row more than asked to tell if there is a next page; the time is cut to the
  // millisecond so the cursor the phone sends back matches the order exactly.
  viewers(member: Member, updateId: string, page: ViewersPage) {
    const seenAt = sql<Date>`date_trunc('milliseconds', ${updateViews.lastSeenAt})`;
    return this.db
      .select({
        id: profiles.id,
        fullName: profiles.fullName,
        photoKey: profiles.photoKey,
        lastSeenAt: seenAt.mapWith(updateViews.lastSeenAt),
      })
      .from(updateViews)
      .innerJoin(profiles, eq(profiles.id, updateViews.profileId))
      .where(
        and(
          eq(updateViews.updateId, updateId),
          madeInGroupOf(member, updateViews.profileId),
          page.after
            ? sql`(${seenAt}, ${updateViews.profileId}) < (${page.after.at}::timestamptz, ${page.after.id}::uuid)`
            : undefined,
        ),
      )
      .orderBy(desc(seenAt), desc(updateViews.profileId))
      .limit(page.limit + 1);
  }
}
