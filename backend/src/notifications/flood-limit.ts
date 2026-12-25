import { HttpException, HttpStatus } from '@nestjs/common';
import { and, eq, gte, sql, type SQL } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import type { Transaction } from '../database/database.js';

// T-06: a trainer's new horse or race tells every owner, so one account cannot make them without a limit.
export const HORSES_PER_DAY = 30;
export const RACES_PER_DAY = 100;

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

type Counted = PgTable & { addedBy: PgColumn; createdAt: PgColumn };

// Removed things still count, or adding and removing in a loop would never reach the limit.
// The lock makes one person's two requests at once wait for each other, so both cannot pass the check.
export async function refuseAboveDailyLimit(
  tx: Transaction,
  table: Counted,
  memberId: string,
  limit: number,
  message: string,
): Promise<void> {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${memberId}, 0))`,
  );
  const [row] = await tx
    .select({ count: sql<number>`count(*)::int` })
    .from(table)
    .where(and(eq(table.addedBy, memberId), gte(table.createdAt, LAST_DAY)));
  if (row!.count >= limit) throw dayIsFull(message);
}

// The same person adding the same thing again within a day is not news, so the owners hear about it once.
export const withinLastDay = (createdAt: PgColumn): SQL =>
  gte(createdAt, LAST_DAY);
