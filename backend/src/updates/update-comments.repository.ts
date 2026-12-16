import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, gt, isNotNull, isNull, sql } from 'drizzle-orm';
import { recordAudit } from '../audit/audit.repository.js';
import { notifyUpdateTrainer } from '../notifications/notifications.repository.js';
import type { Member } from '../auth/member.js';
import type { Database, Transaction } from '../database/database.js';
import { profiles, updateComments } from '../database/schema/index.js';
import type { PageAfterId } from '../common/paging.js';

const commentColumns = {
  id: updateComments.id,
  body: updateComments.body,
  createdAt: updateComments.createdAt,
  editedAt: updateComments.editedAt,
  profileId: updateComments.profileId,
  authorName: profiles.fullName,
};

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

  private selectComments() {
    return this.db
      .select(commentColumns)
      .from(updateComments)
      .innerJoin(profiles, eq(profiles.id, updateComments.profileId));
  }

  // Oldest first, like a conversation, one row more than asked to tell if there is a next page.
  list(updateId: string, page: PageAfterId) {
    return this.selectComments()
      .where(
        and(
          eq(updateComments.updateId, updateId),
          isNull(updateComments.deletedAt),
          page.after ? gt(updateComments.id, page.after) : undefined,
        ),
      )
      .orderBy(asc(updateComments.id))
      .limit(page.limit + 1);
  }

  async find(updateId: string, id: string) {
    const [row] = await this.selectComments().where(
      and(
        eq(updateComments.id, id),
        eq(updateComments.updateId, updateId),
        isNull(updateComments.deletedAt),
      ),
    );
    return row;
  }

  // The comment and the trainer's notification are saved together (R10: never about your own action).
  create(updateId: string, profileId: string, body: string): Promise<string> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .insert(updateComments)
        .values({ updateId, profileId, body })
        .returning({ id: updateComments.id });
      await notifyUpdateTrainer(tx, 'newComment', updateId, profileId);
      return row!.id;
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
