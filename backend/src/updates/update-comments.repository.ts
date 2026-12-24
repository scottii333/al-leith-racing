import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, gt, isNotNull, isNull, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { recordAudit } from '../audit/audit.repository.js';
import {
  notifyReplyRecipients,
  notifyUpdateTrainer,
} from '../notifications/notifications.repository.js';
import type { Member } from '../auth/member.js';
import { madeInGroupOf } from '../auth/member-visibility.js';
import type { Database, Transaction } from '../database/database.js';
import { profiles, updateComments } from '../database/schema/index.js';
import type { PageAfterId } from '../common/paging.js';

const parentComment = alias(updateComments, 'parent_comment');

// R38: a comment, and the number of replies under it, hold only the people the member may see.
const commentColumns = (member: Member) => ({
  id: updateComments.id,
  parentId: updateComments.parentId,
  // Only replies that are not removed; always 0 on a reply, which has none (decision 0086).
  replyCount: sql<number>`(select count(*)::int from ${updateComments} as reply where reply.parent_id = ${updateComments.id} and reply.deleted_at is null and ${madeInGroupOf(member, sql`reply.profile_id`)})`,
  body: updateComments.body,
  createdAt: updateComments.createdAt,
  editedAt: updateComments.editedAt,
  profileId: updateComments.profileId,
  authorName: profiles.fullName,
  authorRole: profiles.role,
  authorPhotoKey: profiles.photoKey,
});

// Hidden, not deleted, and written in the admin record in the same step (decision 2).
// Takes the caller's transaction, so closing a report can hide the comment in its own step (decision 0075).
export async function hideComment(
  tx: Transaction,
  actorId: string,
  id: string,
): Promise<boolean> {
  const [row] = await tx
    .update(updateComments)
    .set({ deletedAt: sql`now()` })
    .where(and(eq(updateComments.id, id), isNull(updateComments.deletedAt)))
    .returning({ id: updateComments.id });
  if (!row) return false;
  await recordAudit(tx, {
    actorId,
    action: 'hide',
    targetTable: 'update_comments',
    targetId: id,
  });
  return true;
}

@Injectable()
export class UpdateCommentsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // A comment of the other group is simply not in the table (R38), whoever asks for it and however.
  private selectComments(member: Member) {
    return this.db
      .select(commentColumns(member))
      .from(updateComments)
      .innerJoin(
        profiles,
        and(
          eq(profiles.id, updateComments.profileId),
          madeInGroupOf(member, updateComments.profileId),
        ),
      )
      .leftJoin(parentComment, eq(parentComment.id, updateComments.parentId));
  }

  // Oldest first, like a conversation, one row more than asked to tell if there is a next page.
  // Replies are not here: they come with their own comment (decision 0086).
  list(member: Member, updateId: string, page: PageAfterId) {
    return this.selectComments(member)
      .where(
        and(
          eq(updateComments.updateId, updateId),
          isNull(updateComments.parentId),
          isNull(updateComments.deletedAt),
          page.after ? gt(updateComments.id, page.after) : undefined,
        ),
      )
      .orderBy(asc(updateComments.id))
      .limit(page.limit + 1);
  }

  // The caller has already found the top-level comment, so a removed one never reaches this query.
  listReplies(
    member: Member,
    updateId: string,
    parentId: string,
    page: PageAfterId,
  ) {
    return this.selectComments(member)
      .where(
        and(
          eq(updateComments.updateId, updateId),
          eq(updateComments.parentId, parentId),
          isNull(updateComments.deletedAt),
          page.after ? gt(updateComments.id, page.after) : undefined,
        ),
      )
      .orderBy(asc(updateComments.id))
      .limit(page.limit + 1);
  }

  async find(member: Member, updateId: string, id: string) {
    const [row] = await this.selectComments(member).where(
      and(
        eq(updateComments.id, id),
        eq(updateComments.updateId, updateId),
        isNull(updateComments.deletedAt),
        // A reply under a removed comment is gone too, and comes back with it (decision 0086).
        isNull(parentComment.deletedAt),
      ),
    );
    return row;
  }

  // Inside a save it reads through that same transaction, so one request never holds two connections.
  async findByClientId(
    profileId: string,
    clientId: string,
    db: Database | Transaction = this.db,
  ) {
    const [row] = await db
      .select({ id: updateComments.id, updateId: updateComments.updateId })
      .from(updateComments)
      .where(
        and(
          eq(updateComments.profileId, profileId),
          eq(updateComments.clientId, clientId),
        ),
      );
    return row;
  }

  // The comment and its notification are saved together (R10: never about your own action).
  // A reply tells the writer of the comment it answers and the trainer who posted; a comment tells the trainer who posted.
  // The same client id again saves nothing and tells no one: the first comment is returned (issue V06).
  create(
    updateId: string,
    profileId: string,
    body: string,
    parentId?: string,
    clientId?: string,
  ): Promise<{ id: string; updateId: string }> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .insert(updateComments)
        .values({ updateId, profileId, body, parentId, clientId })
        .onConflictDoNothing({
          target: [updateComments.profileId, updateComments.clientId],
        })
        .returning({ id: updateComments.id });
      if (!row) return (await this.findByClientId(profileId, clientId!, tx))!;
      if (parentId)
        await notifyReplyRecipients(tx, updateId, parentId, profileId);
      else await notifyUpdateTrainer(tx, 'newComment', updateId, profileId);
      return { id: row.id, updateId };
    });
  }

  // Scoped to the author in the query too, and "Edited" is set only when the words really change.
  async edit(profileId: string, id: string, body: string): Promise<boolean> {
    const [row] = await this.db
      .update(updateComments)
      .set({
        body,
        editedAt: sql`case when ${updateComments.body} is distinct from ${body} then now() else ${updateComments.editedAt} end`,
      })
      .where(
        and(
          eq(updateComments.id, id),
          eq(updateComments.profileId, profileId),
          isNull(updateComments.deletedAt),
        ),
      )
      .returning({ id: updateComments.id });
    return Boolean(row);
  }

  hide(member: Member, id: string): Promise<boolean> {
    return this.db.transaction((tx) => hideComment(tx, member.id, id));
  }

  // Hidden rows are kept so the admin can undo a mistake (database.md, section 8).
  restore(member: Member, updateId: string, id: string): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(updateComments)
        .set({ deletedAt: null })
        .where(
          and(
            eq(updateComments.id, id),
            eq(updateComments.updateId, updateId),
            isNotNull(updateComments.deletedAt),
          ),
        )
        .returning({ id: updateComments.id });
      if (!row) return false;
      await recordAudit(tx, {
        actorId: member.id,
        action: 'restore',
        targetTable: 'update_comments',
        targetId: id,
      });
      return true;
    });
  }
}
