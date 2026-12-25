import { and, eq, exists, isNull, type SQL } from 'drizzle-orm';
import { madeInGroupOf } from '../auth/member-visibility.js';
import { ownTrainerOnly, type Member } from '../auth/member.js';
import type { Database } from '../database/database.js';
import { horses, horseTrainers } from '../database/schema/index.js';

// R3 and R38 in the query itself: a trainer's horses are only those they train, an owner's only their group's, and any other is simply not found.
// A removed horse is never shown, to anyone.
export function horseVisibleTo(db: Database, member: Member): SQL | undefined {
  const trainerId = ownTrainerOnly(member);
  return and(
    isNull(horses.deletedAt),
    trainerId
      ? exists(
          db
            .select()
            .from(horseTrainers)
            .where(
              and(
                eq(horseTrainers.horseId, horses.id),
                eq(horseTrainers.trainerId, trainerId),
              ),
            ),
        )
      : madeInGroupOf(member, horses.addedBy),
  );
}

// A trainer posts and enters races only for a horse they train that is not removed (R4); the database checks it again.
export async function trainsHorse(
  db: Database,
  trainerId: string,
  horseId: string,
): Promise<boolean> {
  const [link] = await db
    .select({ horseId: horseTrainers.horseId })
    .from(horseTrainers)
    .innerJoin(
      horses,
      and(eq(horses.id, horseTrainers.horseId), isNull(horses.deletedAt)),
    )
    .where(
      and(
        eq(horseTrainers.horseId, horseId),
        eq(horseTrainers.trainerId, trainerId),
      ),
    );
  return link !== undefined;
}
