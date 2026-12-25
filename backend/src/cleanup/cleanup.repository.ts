import {
  and,
  count,
  eq,
  inArray,
  isNotNull,
  isNull,
  lt,
  lte,
  ne,
  not,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import type { Database } from '../database/database.js';
import {
  devices,
  horses,
  notifications,
  profiles,
  reports,
  trainers,
  updateMedia,
  updates,
  wins,
} from '../database/schema/index.js';
import type { FilePointer } from './cleanup.rules.js';

type FileColumn = {
  table: PgTable;
  key: PgColumn;
  /** When the thing that owns the file was removed. Left out: its file stays as long as the row names it. */
  removedAt?: SQL;
  /** Rows that name a file no longer in storage do not count. */
  only?: SQL;
};

// The admin must still see what was reported, so an open report keeps the files of its update.
const hasOpenReport = sql`exists (select 1 from ${reports} where ${reports.updateId} = ${updates.id} and ${reports.state} = 'open')`;

const media = {
  table: updateMedia,
  removedAt: sql`(select ${updates.deletedAt} from ${updates} where ${updates.id} = ${updateMedia.updateId} and not ${hasOpenReport})`,
  only: ne(updateMedia.status, 'failed'),
};

// Every column that names a stored file; a test fails when a new `_key` column is missing here, because its files would look unused.
// Hidden public content can be brought back at any time, so its photos always count as needed.
export const FILE_COLUMNS: FileColumn[] = [
  { table: profiles, key: profiles.photoKey },
  {
    table: horses,
    key: horses.photoKey,
    removedAt: sql`${horses.deletedAt}`,
  },
  { ...media, key: updateMedia.mediaKey },
  { ...media, key: updateMedia.posterKey },
  { table: trainers, key: trainers.photoKey },
  { table: wins, key: wins.photoKey },
  { table: wins, key: wins.newsPhotoKey },
];

export async function filePointers(db: Database): Promise<FilePointer[]> {
  const lists = await Promise.all(
    FILE_COLUMNS.map(({ table, key, removedAt, only }) =>
      db
        .select({
          key: sql<string>`${key}`,
          removedAt: (removedAt ?? sql`null::timestamptz`).mapWith(
            updates.deletedAt,
          ) as SQL<Date | null>,
        })
        .from(table)
        .where(and(isNotNull(key), only)),
    ),
  );
  return lists.flat();
}

/** The folders of the trainers with an open report about one of their updates. */
export async function reportedFolders(db: Database): Promise<string[]> {
  const rows = await db
    .selectDistinct({ trainerId: updates.trainerId })
    .from(reports)
    .innerJoin(updates, eq(updates.id, reports.updateId))
    .where(eq(reports.state, 'open'));
  return rows.map(({ trainerId }) => `updates/${trainerId}/`);
}

// Updates and horses removed before this day give up these files, so nothing is ever brought back with a file that is gone.
// An update keeps its rows, marked as failed; a horse only loses its photo, because its races and wins still matter.
export function letGo(db: Database, keys: string[], before: Date) {
  return db.transaction(async (tx) => {
    const named = or(
      inArray(updateMedia.mediaKey, keys),
      inArray(updateMedia.posterKey, keys),
    );
    // Locked first: someone bringing the update back at this moment waits, and then hears that its files are gone.
    const removed = await tx
      .select({ id: updates.id })
      .from(updates)
      .where(
        and(
          lte(updates.deletedAt, before),
          not(hasOpenReport),
          inArray(
            updates.id,
            tx
              .select({ id: updateMedia.updateId })
              .from(updateMedia)
              .where(named),
          ),
        ),
      )
      .for('update');
    await tx
      .update(updateMedia)
      .set({ status: 'failed' })
      .where(
        and(
          named,
          inArray(
            updateMedia.updateId,
            removed.map(({ id }) => id),
          ),
        ),
      );
    await tx
      .update(horses)
      .set({ photoKey: null })
      .where(
        and(lte(horses.deletedAt, before), inArray(horses.photoKey, keys)),
      );
  });
}

// Unread lines stay, so nobody loses news they have not seen.
const readLongAgo = (before: Date) =>
  and(isNotNull(notifications.readAt), lt(notifications.createdAt, before));

// The app registers its phone again each time it is opened, so an old date means nobody uses it.
const visitorsLongGone = (before: Date) =>
  and(isNull(devices.profileId), lt(devices.lastSeenAt, before));

export async function countReadNotifications(db: Database, before: Date) {
  const [row] = await db
    .select({ n: count() })
    .from(notifications)
    .where(readLongAgo(before));
  return row!.n;
}

export async function countVisitorPhones(db: Database, before: Date) {
  const [row] = await db
    .select({ n: count() })
    .from(devices)
    .where(visitorsLongGone(before));
  return row!.n;
}

export async function deleteReadNotifications(db: Database, before: Date) {
  const rows = await db
    .delete(notifications)
    .where(readLongAgo(before))
    .returning({ id: notifications.id });
  return rows.length;
}

/** Answers what is left to forget at Amazon SNS. */
export const deleteVisitorPhones = (db: Database, before: Date) =>
  db
    .delete(devices)
    .where(visitorsLongGone(before))
    .returning({ snsEndpoint: devices.snsEndpoint });
