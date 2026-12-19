import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  lt,
  ne,
  notExists,
  or,
  sql,
} from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { MEMBER_ROLES, type MemberRole } from '../auth/member.js';
import type { PageAfterId } from '../common/paging.js';
import type { Database, Transaction } from '../database/database.js';
import {
  contentHorses,
  horses,
  notifications,
  profiles,
  raceDays,
  raceEntries,
  reports,
  updateComments,
  updates,
  wins,
} from '../database/schema/index.js';

type NewNotification = Omit<typeof notifications.$inferInsert, 'profileId'>;

// Members are a few dozen people, so the list of who gets it is read first, then written in one step.
async function notify(
  tx: Transaction,
  recipientIds: string[],
  row: NewNotification,
) {
  if (recipientIds.length === 0) return;
  await tx
    .insert(notifications)
    .values(recipientIds.map((profileId) => ({ ...row, profileId })));
}

const notRemoved = ne(profiles.status, 'removed');

// A like or comment tells the trainer who posted, never the person who did it (R10). A person who likes, unlikes and
// likes again tells the trainer once, so a toggling loop cannot fill their list.
export async function notifyUpdateTrainer(
  tx: Transaction,
  kind: 'postLiked' | 'newComment',
  updateId: string,
  actorId: string,
): Promise<void> {
  const recipients = await tx
    .select({ id: profiles.id })
    .from(profiles)
    .innerJoin(updates, eq(updates.trainerId, profiles.id))
    .where(
      and(
        eq(updates.id, updateId),
        notRemoved,
        ne(profiles.id, actorId),
        kind === 'postLiked'
          ? notExists(
              tx
                .select({ one: sql`1` })
                .from(notifications)
                .where(
                  and(
                    eq(notifications.profileId, profiles.id),
                    eq(notifications.kind, 'postLiked'),
                    eq(notifications.updateId, updateId),
                    eq(notifications.actorId, actorId),
                  ),
                ),
            )
          : undefined,
      ),
    );
  await notify(
    tx,
    recipients.map((r) => r.id),
    { kind, updateId, actorId },
  );
}

// A reply tells the writer of the comment it answers and the trainer who posted, once each (one notice if they are the same person), never the person replying (R10, decision 0086).
export async function notifyReplyRecipients(
  tx: Transaction,
  updateId: string,
  parentId: string,
  actorId: string,
): Promise<void> {
  const recipients = await tx
    .selectDistinct({ id: profiles.id })
    .from(profiles)
    .where(
      and(
        notRemoved,
        ne(profiles.id, actorId),
        or(
          // The writer counts only while the comment they wrote is not removed.
          inArray(
            profiles.id,
            tx
              .select({ id: updateComments.profileId })
              .from(updateComments)
              .where(
                and(
                  eq(updateComments.id, parentId),
                  isNull(updateComments.deletedAt),
                ),
              ),
          ),
          inArray(
            profiles.id,
            tx
              .select({ id: updates.trainerId })
              .from(updates)
              .innerJoin(
                updateComments,
                and(
                  eq(updateComments.updateId, updates.id),
                  eq(updateComments.id, parentId),
                  isNull(updateComments.deletedAt),
                ),
              )
              .where(eq(updates.id, updateId)),
          ),
        ),
      ),
    );
  await notify(
    tx,
    recipients.map((r) => r.id),
    { kind: 'newReply', updateId, actorId },
  );
}

// Read lines older than this are deleted by the clean-up command, so the table cannot grow without a bound (T-06).
export const READ_NOTIFICATION_DAYS = 90;

// Unread lines stay, so nobody loses news they have not seen.
export async function pruneReadNotifications(db: Database): Promise<number> {
  const rows = await db
    .delete(notifications)
    .where(
      and(
        isNotNull(notifications.readAt),
        lt(
          notifications.createdAt,
          sql`now() - make_interval(days => ${READ_NOTIFICATION_DAYS})`,
        ),
      ),
    )
    .returning({ id: notifications.id });
  return rows.length;
}

// Everyone in these roles who has not been removed, except the person who acted (R10).
async function notifyRoles(
  tx: Transaction,
  roles: readonly MemberRole[],
  row: NewNotification & { actorId: string },
): Promise<void> {
  const recipients = await tx
    .select({ id: profiles.id })
    .from(profiles)
    .where(
      and(
        notRemoved,
        inArray(profiles.role, [...roles]),
        ne(profiles.id, row.actorId),
      ),
    );
  await notify(
    tx,
    recipients.map((r) => r.id),
    row,
  );
}

// News from the club (a new win, a new race day) goes to every member except the admin who added it.
export function notifyMembers(
  tx: Transaction,
  row:
    | { kind: 'newWin'; winId: string; actorId: string }
    | { kind: 'raceDay'; raceDayId: string; actorId: string },
): Promise<void> {
  return notifyRoles(tx, MEMBER_ROLES, row);
}

// A trainer's new horse or race goes to the owners and the system admin, who see every trainer's (R3).
export function notifyOwnersAndAdmin(
  tx: Transaction,
  row:
    | { kind: 'horseAdded'; horseId: string; actorId: string }
    | { kind: 'raceAdded'; raceEntryId: string; actorId: string },
): Promise<void> {
  return notifyRoles(tx, ['owner', 'system_admin'], row);
}

// A new report goes to every system admin, who acts on it; nobody else is told (decision 0075).
export function notifyAdmins(
  tx: Transaction,
  row: { kind: 'newReport'; reportId: string; actorId: string },
): Promise<void> {
  return notifyRoles(tx, ['system_admin'], row);
}

const actor = alias(profiles, 'actor');
const updateHorse = alias(horses, 'update_horse');
const winHorse = alias(contentHorses, 'win_horse');
const raceHorse = alias(horses, 'race_horse');

@Injectable()
export class NotificationsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // Only the caller's own, and never about an update, a win, a race or a horse that was removed since.
  // A race of a removed horse counts as removed; a win and an update do not (decisions 0077 and 0091).
  private ownAndShown(profileId: string) {
    return and(
      eq(notifications.profileId, profileId),
      or(isNull(notifications.updateId), isNull(updates.deletedAt)),
      or(isNull(notifications.winId), isNull(wins.deletedAt)),
      or(
        isNull(notifications.raceEntryId),
        and(isNull(raceEntries.deletedAt), isNull(raceHorse.deletedAt)),
      ),
      or(isNull(notifications.horseId), isNull(horses.deletedAt)),
    );
  }

  // Everything a line in Notifications needs, in one query.
  list(profileId: string, page: PageAfterId) {
    return this.db
      .select({
        id: notifications.id,
        kind: notifications.kind,
        createdAt: notifications.createdAt,
        readAt: notifications.readAt,
        actorId: actor.id,
        actorName: actor.fullName,
        updateId: updates.id,
        updateHorseSlug: updateHorse.slug,
        updateHorseName: updateHorse.name,
        horseSlug: horses.slug,
        horseName: horses.name,
        winSlug: wins.slug,
        winRaceNameEn: wins.raceNameEn,
        winRaceNameAr: wins.raceNameAr,
        winRacecourseEn: wins.racecourseEn,
        winRacecourseAr: wins.racecourseAr,
        winHorseName: winHorse.name,
        raceDayId: raceDays.id,
        raceDayDate: raceDays.raceDate,
        raceDayVenue: raceDays.venue,
        raceEntryId: raceEntries.id,
        raceName: raceEntries.raceName,
        raceRacecourse: raceEntries.racecourse,
        raceDate: raceEntries.raceDate,
        raceHorseSlug: raceHorse.slug,
        raceHorseName: raceHorse.name,
        reportId: reports.id,
        reportKind: reports.kind,
      })
      .from(notifications)
      .leftJoin(actor, eq(actor.id, notifications.actorId))
      .leftJoin(updates, eq(updates.id, notifications.updateId))
      .leftJoin(
        updateHorse,
        and(eq(updateHorse.id, updates.horseId), isNull(updateHorse.deletedAt)),
      )
      .leftJoin(horses, eq(horses.id, notifications.horseId))
      .leftJoin(wins, eq(wins.id, notifications.winId))
      .leftJoin(winHorse, eq(winHorse.id, wins.horseId))
      .leftJoin(raceDays, eq(raceDays.id, notifications.raceDayId))
      .leftJoin(raceEntries, eq(raceEntries.id, notifications.raceEntryId))
      .leftJoin(raceHorse, eq(raceHorse.id, raceEntries.horseId))
      .leftJoin(reports, eq(reports.id, notifications.reportId))
      .where(
        and(
          this.ownAndShown(profileId),
          page.after ? lt(notifications.id, page.after) : undefined,
        ),
      )
      .orderBy(desc(notifications.id))
      .limit(page.limit + 1);
  }

  async unreadCount(profileId: string): Promise<number> {
    const [row] = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(notifications)
      .leftJoin(updates, eq(updates.id, notifications.updateId))
      .leftJoin(
        updateHorse,
        and(eq(updateHorse.id, updates.horseId), isNull(updateHorse.deletedAt)),
      )
      .leftJoin(horses, eq(horses.id, notifications.horseId))
      .leftJoin(wins, eq(wins.id, notifications.winId))
      .leftJoin(raceEntries, eq(raceEntries.id, notifications.raceEntryId))
      .leftJoin(raceHorse, eq(raceHorse.id, raceEntries.horseId))
      .where(and(this.ownAndShown(profileId), isNull(notifications.readAt)));
    return row?.count ?? 0;
  }

  // Limited to the caller's own row, so someone else's notification is simply not found.
  async markRead(profileId: string, id: string): Promise<boolean> {
    const rows = await this.db
      .update(notifications)
      .set({ readAt: sql`coalesce(${notifications.readAt}, now())` })
      .where(
        and(eq(notifications.id, id), eq(notifications.profileId, profileId)),
      )
      .returning({ id: notifications.id });
    return rows.length > 0;
  }

  async markAllRead(profileId: string): Promise<void> {
    await this.db
      .update(notifications)
      .set({ readAt: sql`now()` })
      .where(
        and(
          eq(notifications.profileId, profileId),
          isNull(notifications.readAt),
        ),
      );
  }
}
