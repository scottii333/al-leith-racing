import { HttpException, HttpStatus } from '@nestjs/common';
import { and, eq, gte, sql, type SQL } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import type { Transaction } from '../database/database.js';
import { updates } from '../database/schema/index.js';

// T-06: a trainer's new horse or race tells every owner, so one account cannot make them without a limit.
export const HORSES_PER_DAY = 30;
export const RACES_PER_DAY = 100;
export const NEW_UPDATES_TOLD_PER_DAY = 20;

const LAST_DAY = sql`now() - interval '24 hours'`;

// The app decides by `errorCode`: "slow down" passes in a minute, this only within a day.
const dayIsFull = (message: string) =>
  new HttpException(
    {
      statusCode: 429,
      error: 'Too Many Requests',
      message,
      errorCode: 'daily_add_limit',
    },
    HttpStatus.TOO_MANY_REQUESTS,
  );

type Counted = PgTable & { createdAt: PgColumn };

// Removed things still count, or adding and removing in a loop would never reach the limit.
// The lock makes one person's two requests at once wait for each other, so both cannot pass the check.
async function countToday(
  tx: Transaction,
  table: Counted,
  owner: PgColumn,
  memberId: string,
): Promise<number> {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${memberId}, 0))`,
  );
  const [row] = await tx
    .select({ count: sql<number>`count(*)::int` })
    .from(table)
    .where(and(eq(owner, memberId), gte(table.createdAt, LAST_DAY)));
  return row!.count;
}

export async function refuseAboveDailyLimit(
  tx: Transaction,
  table: Counted & { addedBy: PgColumn },
  memberId: string,
  limit: number,
  message: string,
): Promise<void> {
  if ((await countToday(tx, table, table.addedBy, memberId)) >= limit)
    throw dayIsFull(message);
}

// Updates have no daily limit of their own, so past this many a new one is saved but tells nobody.
// Call it after the insert, so the new update is in the count.
export async function isNewUpdateStillTold(
  tx: Transaction,
  memberId: string,
): Promise<boolean> {
  const today = await countToday(tx, updates, updates.postedBy, memberId);
  return today <= NEW_UPDATES_TOLD_PER_DAY;
}

// The same person adding the same thing again within a day is not news, so the owners hear about it once.
export const withinLastDay = (createdAt: PgColumn): SQL =>
  gte(createdAt, LAST_DAY);
