import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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
import { ownTrainerOnly, type Member } from '../auth/member.js';
import type { Database } from '../database/database.js';
import {
  FOREIGN_KEY_VIOLATION,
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
      .innerJoin(horses, eq(horses.id, raceEntries.horseId))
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

  // The database refuses a horse the trainer does not train, or the same race twice (R7).
  // Insert, then catch the error: checking first would let two requests both pass.
  async create(
    member: Member,
    trainerId: string,
    input: CreateRaceEntry,
  ): Promise<string> {
    try {
      const [row] = await this.db
        .insert(raceEntries)
        .values({ ...input, trainerId, addedBy: member.id })
        .returning({ id: raceEntries.id });
      return row!.id;
    } catch (error) {
      const code = pgErrorCode(error);
      // The same-race rule is checked before the trainer link, so another trainer's horse must still be "not found" (R3).
      if (code === UNIQUE_VIOLATION && (await this.trains(trainerId, input)))
        throw new ConflictException('This race is already added');
      if (code === FOREIGN_KEY_VIOLATION || code === UNIQUE_VIOLATION)
        throw new NotFoundException('Horse not found');
      throw error;
    }
  }

  private async trains(trainerId: string, input: CreateRaceEntry) {
    const [link] = await this.db
      .select({ horseId: horseTrainers.horseId })
      .from(horseTrainers)
      .where(
        and(
          eq(horseTrainers.horseId, input.horseId),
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
  async restore(member: Member, id: string): Promise<boolean> {
    try {
      return await this.db.transaction(async (tx) => {
        const [row] = await tx
          .update(raceEntries)
          .set({ deletedAt: null })
          .where(and(eq(raceEntries.id, id), isNotNull(raceEntries.deletedAt)))
          .returning({ id: raceEntries.id });
        if (!row) return false;
        await recordAudit(tx, {
          actorId: member.id,
          action: 'restore',
          targetTable: 'race_entries',
          targetId: id,
        });
        return true;
      });
    } catch (error) {
      if (pgErrorCode(error) === UNIQUE_VIOLATION)
        throw new ConflictException('An identical race is already added');
      throw error;
    }
  }
}
