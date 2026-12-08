import { ConflictException, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, gte, inArray, sql } from 'drizzle-orm';
import { recordAudit } from '../audit/audit.repository.js';
import type { Member } from '../auth/member.js';
import { readDateCursor } from '../common/date-cursor.js';
import type { Database } from '../database/database.js';
import { pgErrorCode, UNIQUE_VIOLATION } from '../database/errors.js';
import { raceDayRaces, raceDays } from '../database/schema/index.js';
import { notifyMembers } from '../notifications/notifications.repository.js';
import type {
  CreateRaceDay,
  ListRaceDays,
  RaceInput,
} from './race-days.schemas.js';

const dayColumns = {
  id: raceDays.id,
  raceDate: raceDays.raceDate,
  venue: raceDays.venue,
};

function toRow(raceDayId: string, race: RaceInput, index: number) {
  const { ages, ...rest } = race;
  return { ...rest, ...ages, raceDayId, position: index + 1 };
}

@Injectable()
export class RaceDaysRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // From today on, soonest first. One row more than asked tells if there is a next page.
  listUpcoming(query: ListRaceDays, today: string) {
    const after = readDateCursor(query.after);
    return this.db
      .select(dayColumns)
      .from(raceDays)
      .where(
        and(
          gte(raceDays.raceDate, today),
          after
            ? sql`(${raceDays.raceDate}, ${raceDays.id}) > (${after.date}, ${after.id})`
            : undefined,
        ),
      )
      .orderBy(asc(raceDays.raceDate), asc(raceDays.id))
      .limit(query.limit + 1);
  }

  async find(id: string) {
    const [row] = await this.db
      .select(dayColumns)
      .from(raceDays)
      .where(eq(raceDays.id, id));
    return row;
  }

  // One query for every day's races, never one per day.
  racesOf(dayIds: string[]) {
    if (dayIds.length === 0) return Promise.resolve([]);
    return this.db
      .select()
      .from(raceDayRaces)
      .where(inArray(raceDayRaces.raceDayId, dayIds))
      .orderBy(asc(raceDayRaces.position));
  }

  // The day, its races and every member's notification are saved together, or not at all.
  async create(member: Member, input: CreateRaceDay): Promise<string> {
    const { races, ...day } = input;
    try {
      return await this.db.transaction(async (tx) => {
        const [row] = await tx
          .insert(raceDays)
          .values(day)
          .returning({ id: raceDays.id });
        const raceDayId = row!.id;
        await tx
          .insert(raceDayRaces)
          .values(races.map((race, index) => toRow(raceDayId, race, index)));
        await notifyMembers(tx, {
          kind: 'raceDay',
          raceDayId,
          actorId: member.id,
        });
        return raceDayId;
      });
    } catch (error) {
      if (pgErrorCode(error) === UNIQUE_VIOLATION)
        throw new ConflictException(
          'This racecourse already has a meeting that day, or two races share a number',
        );
      throw error;
    }
  }

  // A calendar entry made by mistake is removed with its races; the admin record keeps what happened.
  remove(member: Member, id: string): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .delete(raceDays)
        .where(eq(raceDays.id, id))
        .returning(dayColumns);
      if (!row) return false;
      await recordAudit(tx, {
        actorId: member.id,
        action: 'remove',
        targetTable: 'race_days',
        targetId: id,
        details: { raceDate: row.raceDate, venue: row.venue },
      });
      return true;
    });
  }
}
