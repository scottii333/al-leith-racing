import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  desc,
  eq,
  inArray,
  isNull,
  lt,
  ne,
  notExists,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { inGroupOfAccount, madeInGroupOf } from '../auth/member-visibility.js';
import { MEMBER_ROLES, type Member, type MemberRole } from '../auth/member.js';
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

type NewNotification = Omit<
  typeof notifications.$inferInsert,
  'profileId' | 'actorId'
> & { actorId: string };

// News about the public content reaches everyone, the stores' reviewers too: it holds nothing a member made (R38).
const PUBLIC_NEWS = ['newWin', 'raceDay'];

// The one place that writes notifications, so no kind can forget who never gets one: a removed account, the person who
// acted (R10) and the other group (R38). Members are a few dozen people, so they are read first, then written in one step.
async function notify(
  tx: Transaction,
  row: NewNotification,
  recipients: SQL | undefined,
): Promise<void> {
  const people = await tx
    .select({ id: profiles.id })
    .from(profiles)
    .where(
      and(
        ne(profiles.status, 'removed'),
        ne(profiles.id, row.actorId),
        PUBLIC_NEWS.includes(row.kind)
          ? undefined
          : inGroupOfAccount(row.actorId),
        recipients,
      ),
    );
  if (people.length === 0) return;
  await tx
    .insert(notifications)
    .values(people.map(({ id }) => ({ ...row, profileId: id })));
}

// A like or comment tells the trainer who posted, never the person who did it (R10). A person who likes, unlikes and
// likes again tells the trainer once, so a toggling loop cannot fill their list.
export function notifyUpdateTrainer(
  tx: Transaction,
  kind: 'postLiked' | 'newComment',
  updateId: string,
  actorId: string,
): Promise<void> {
  const trainer = tx
    .select({ id: updates.trainerId })
    .from(updates)
    .where(eq(updates.id, updateId));
  const toldBefore = tx
    .select({ one: sql`1` })
    .from(notifications)
    .where(
      and(
        eq(notifications.profileId, profiles.id),
        eq(notifications.kind, 'postLiked'),
        eq(notifications.updateId, updateId),
        eq(notifications.actorId, actorId),
      ),
    );
  return notify(
    tx,
    { kind, updateId, actorId },
    and(
      inArray(profiles.id, trainer),
      kind === 'postLiked' ? notExists(toldBefore) : undefined,
    ),
  );
}

// A reply tells the writer of the comment it answers and the trainer who posted, once each (one notice if they are the same person), never the person replying (R10, decision 0086).
export function notifyReplyRecipients(
  tx: Transaction,
  updateId: string,
  parentId: string,
  actorId: string,
): Promise<void> {
  // The writer counts only while the comment they wrote is not removed.
  const writer = tx
    .select({ id: updateComments.profileId })
    .from(updateComments)
    .where(
      and(eq(updateComments.id, parentId), isNull(updateComments.deletedAt)),
    );
  const trainer = tx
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
    .where(eq(updates.id, updateId));
  return notify(
    tx,
    { kind: 'newReply', updateId, actorId },
    or(inArray(profiles.id, writer), inArray(profiles.id, trainer)),
  );
}

// Everyone in these roles, less those `notify` never tells.
function notifyRoles(
  tx: Transaction,
  roles: readonly MemberRole[],
  row: NewNotification,
): Promise<void> {
  return notify(tx, row, inArray(profiles.role, [...roles]));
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

// A trainer's new update, horse or race goes to the owners and the system admin, who see every trainer's (R3).
export function notifyOwnersAndAdmin(
  tx: Transaction,
  row:
    | { kind: 'newPost'; updateId: string; actorId: string }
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

  // Everything a line in Notifications needs, in one query. Public news names nobody of the other group (R38).
  list(member: Member, page: PageAfterId) {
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
      .leftJoin(
        actor,
        and(
          eq(actor.id, notifications.actorId),
          madeInGroupOf(member, actor.id),
        ),
      )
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
          this.ownAndShown(member.id),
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
