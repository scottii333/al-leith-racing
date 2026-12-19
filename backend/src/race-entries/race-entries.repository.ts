import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  asc,
  eq,
  gte,
  inArray,
  isNotNull,
  isNull,
  sql,
  type SQL,
} from 'drizzle-orm';
import { recordAudit } from '../audit/audit.repository.js';
import {
  RACES_PER_DAY,
  refuseAboveDailyLimit,
  withinLastDay,
} from '../notifications/flood-limit.js';
import { notifyOwnersAndAdmin } from '../notifications/notifications.repository.js';
import { ownTrainerOnly, type Member } from '../auth/member.js';
import type { Database, Transaction } from '../database/database.js';
import {
  FOREIGN_KEY_VIOLATION,
  pgConstraint,
  pgErrorCode,
  UNIQUE_VIOLATION,
} from '../database/errors.js';
import {
  horses,
  horseTrainers,
  profiles,
  raceEntries,
} from '../database/schema/index.js';
import { readDateCursor } from '../common/date-cursor.js';
import type {
  CreateRaceEntry,
  ListRaceEntries,
} from './race-entries.schemas.js';

// Only this rule means "the same race", so a unique rule added later never gets its answer (R7).
function isSameRace(error: unknown): boolean {
  return (
    pgErrorCode(error) === UNIQUE_VIOLATION &&
    pgConstraint(error) === 'race_entries_same_race_key'
  );
}

export type CreateResult = { id: string } | 'not-linked' | 'same-race';
export type UpdateResult = 'updated' | 'not-found' | 'not-linked' | 'same-race';
export type RestoreResult = 'restored' | 'not-found' | 'same-race';

const entryColumns = {
  id: raceEntries.id,
  raceName: raceEntries.raceName,
  racecourse: raceEntries.racecourse,
  raceDate: raceEntries.raceDate,
  startTime: raceEntries.startTime,
  metres: raceEntries.metres,
  raceClass: raceEntries.raceClass,
  trainerId: raceEntries.trainerId,
  trainerName: profiles.fullName,
  horseId: horses.id,
  horseSlug: horses.slug,
  horseName: horses.name,
};

// The share lock makes a horse being removed at this moment finish first, so a race is never added to a removed horse (decision 0077).
async function horseIsShown(tx: Transaction, horseId: string) {
  const [horse] = await tx
    .select({ id: horses.id })
    .from(horses)
    .where(and(eq(horses.id, horseId), isNull(horses.deletedAt)))
    .for('share');
  return horse !== undefined;
}

@Injectable()
export class RaceEntriesRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // R3 in the query: another trainer's race is simply not found. Removed races are never shown.
  private visibleTo(member: Member, trainerIds?: string[]): SQL | undefined {
    const own = ownTrainerOnly(member);
    const trainerFilter = own
      ? eq(raceEntries.trainerId, own)
      : trainerIds?.length
        ? inArray(raceEntries.trainerId, trainerIds)
        : undefined;
    return and(isNull(raceEntries.deletedAt), trainerFilter);
  }

  private selectEntries() {
    return this.db
      .select(entryColumns)
      .from(raceEntries)
      .innerJoin(
        horses,
        and(eq(horses.id, raceEntries.horseId), isNull(horses.deletedAt)),
      )
      .innerJoin(profiles, eq(profiles.id, raceEntries.trainerId));
  }

  // R8: from today on, soonest first. One row more than asked tells if there is a next page.
  listUpcoming(member: Member, query: ListRaceEntries, today: string) {
    const after = readDateCursor(query.after);
    return this.selectEntries()
      .where(
        and(
          this.visibleTo(member, query.trainerId),
          gte(raceEntries.raceDate, today),
          after
            ? sql`(${raceEntries.raceDate}, ${raceEntries.id}) > (${after.date}, ${after.id})`
            : undefined,
        ),
      )
      .orderBy(asc(raceEntries.raceDate), asc(raceEntries.id))
      .limit(query.limit + 1);
  }

  async find(member: Member, id: string) {
    const [row] = await this.selectEntries().where(
      and(eq(raceEntries.id, id), this.visibleTo(member)),
    );
    return row;
  }

  // The database refuses a horse the trainer does not train, or the same race twice (R7): insert, then
  // catch the error, since checking first would let two requests both pass. The owners' and admin's
  // notifications are saved with the race, or not at all.
  async create(
    member: Member,
    trainerId: string,
    input: CreateRaceEntry,
  ): Promise<CreateResult> {
    try {
      return await this.db.transaction(async (tx): Promise<CreateResult> => {
        if (!(await horseIsShown(tx, input.horseId))) return 'not-linked';
        await refuseAboveDailyLimit(
          tx,
          raceEntries,
          member.id,
          RACES_PER_DAY,
          'Too many races added today',
        );
        // Add, remove and add again must not tell the owners again (T-06).
        const [told] = await tx
          .select({ id: raceEntries.id })
          .from(raceEntries)
          .where(
            and(
              eq(raceEntries.addedBy, member.id),
              eq(raceEntries.horseId, input.horseId),
              eq(raceEntries.raceDate, input.raceDate),
              sql`lower(${raceEntries.raceName}) = lower(${input.raceName})`,
              withinLastDay(raceEntries.createdAt),
            ),
          )
          .limit(1);
        const [row] = await tx
          .insert(raceEntries)
          .values({ ...input, trainerId, addedBy: member.id })
          .returning({ id: raceEntries.id });
        if (!told)
          await notifyOwnersAndAdmin(tx, {
            kind: 'raceAdded',
            raceEntryId: row!.id,
            actorId: member.id,
          });
        return { id: row!.id };
      });
    } catch (error) {
      if (pgErrorCode(error) === FOREIGN_KEY_VIOLATION) return 'not-linked';
      if (isSameRace(error)) return 'same-race';
      throw error;
    }
  }

  // The same database rules as create answer a horse the trainer does not train or the same race twice (R7).
  // A field left out is cleared, since the app sends the whole race each time.
  async update(
    trainerId: string,
    id: string,
    input: CreateRaceEntry,
  ): Promise<UpdateResult> {
    try {
      return await this.db.transaction(async (tx): Promise<UpdateResult> => {
        if (!(await horseIsShown(tx, input.horseId))) return 'not-linked';
        const [row] = await tx
          .update(raceEntries)
          .set({
            ...input,
            startTime: input.startTime ?? null,
            metres: input.metres ?? null,
            raceClass: input.raceClass ?? null,
          })
          .where(
            and(
              eq(raceEntries.id, id),
              eq(raceEntries.trainerId, trainerId),
              isNull(raceEntries.deletedAt),
            ),
          )
          .returning({ id: raceEntries.id });
        return row ? 'updated' : 'not-found';
      });
    } catch (error) {
      if (pgErrorCode(error) === FOREIGN_KEY_VIOLATION) return 'not-linked';
      if (isSameRace(error)) return 'same-race';
      throw error;
    }
  }

  async trainsHorse(trainerId: string, horseId: string): Promise<boolean> {
    const [link] = await this.db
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

  // Hidden, not deleted, and written in the admin record in the same step (decision 2).
  hide(member: Member, id: string): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(raceEntries)
        .set({ deletedAt: sql`now()` })
        .where(and(eq(raceEntries.id, id), isNull(raceEntries.deletedAt)))
        .returning({ id: raceEntries.id });
      if (!row) return false;
      await recordAudit(tx, {
        actorId: member.id,
        action: 'hide',
        targetTable: 'race_entries',
        targetId: id,
      });
      return true;
    });
  }

  // Hidden rows are kept so the admin can undo a mistake (database.md, section 8).
  // The same race added again since then stays, so bringing back the old one is refused (R7).
  async restore(member: Member, id: string): Promise<RestoreResult> {
    try {
      return await this.db.transaction(async (tx): Promise<RestoreResult> => {
        const [row] = await tx
          .update(raceEntries)
          .set({ deletedAt: null })
          .where(and(eq(raceEntries.id, id), isNotNull(raceEntries.deletedAt)))
          .returning({ id: raceEntries.id });
        if (!row) return 'not-found';
        await recordAudit(tx, {
          actorId: member.id,
          action: 'restore',
          targetTable: 'race_entries',
          targetId: id,
        });
        return 'restored';
      });
    } catch (error) {
      if (isSameRace(error)) return 'same-race';
      throw error;
    }
  }
}
