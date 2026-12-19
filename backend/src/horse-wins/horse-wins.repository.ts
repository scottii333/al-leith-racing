import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  desc,
  eq,
  exists,
  isNotNull,
  isNull,
  sql,
  type SQL,
} from 'drizzle-orm';
import { recordAudit } from '../audit/audit.repository.js';
import { ownTrainerOnly, type Member } from '../auth/member.js';
import { readDateCursor } from '../common/date-cursor.js';
import type { Database } from '../database/database.js';
import {
  CHECK_VIOLATION,
  pgConstraint,
  pgErrorCode,
  UNIQUE_VIOLATION,
} from '../database/errors.js';
import { horses, horseTrainers, horseWins } from '../database/schema/index.js';
import type { HorseWinInput, ListHorseWins } from './horse-wins.schemas.js';

export type CreateResult = { id: string } | 'horse-not-found' | RefusedSave;
export type UpdateResult = 'updated' | 'not-found' | RefusedSave;
export type RestoreResult = 'restored' | 'not-found' | RefusedSave;
type RefusedSave = 'same-race' | 'too-many';

// Only these two rules mean "same race" and "too many", so a rule added later never gets their answers.
function refusedSave(error: unknown): RefusedSave | undefined {
  const constraint = pgConstraint(error);
  if (
    pgErrorCode(error) === UNIQUE_VIOLATION &&
    constraint === 'horse_wins_same_race_key'
  )
    return 'same-race';
  if (
    pgErrorCode(error) === CHECK_VIOLATION &&
    constraint === 'horse_wins_at_most_200'
  )
    return 'too-many';
  return undefined;
}

const winColumns = {
  id: horseWins.id,
  horseId: horseWins.horseId,
  raceName: horseWins.raceName,
  racecourse: horseWins.racecourse,
  country: horseWins.country,
  raceDate: horseWins.raceDate,
  level: horseWins.level,
  jockey: horseWins.jockey,
  metres: horseWins.metres,
  winningTime: horseWins.winningTime,
  margin: horseWins.margin,
  odds: horseWins.odds,
  fieldSize: horseWins.fieldSize,
  surface: horseWins.surface,
  prize: horseWins.prize,
  report: horseWins.report,
  createdAt: horseWins.createdAt,
};

// The app sends the whole win, so a detail left out is cleared.
const winValues = (input: HorseWinInput) => ({
  raceName: input.raceName,
  racecourse: input.racecourse,
  country: input.country,
  raceDate: input.raceDate,
  level: input.level ?? null,
  jockey: input.jockey ?? null,
  metres: input.metres ?? null,
  winningTime: input.winningTime ?? null,
  margin: input.margin ?? null,
  odds: input.odds ?? null,
  fieldSize: input.fieldSize ?? null,
  surface: input.surface ?? null,
  prize: input.prize ?? null,
  report: input.report ?? null,
});

@Injectable()
export class HorseWinsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // R3 in the query itself: a trainer sees only the horses they train, and a removed horse is shown to nobody.
  private horseVisibleTo(member: Member): SQL | undefined {
    const trainerId = ownTrainerOnly(member);
    return and(
      isNull(horses.deletedAt),
      trainerId
        ? exists(
            this.db
              .select()
              .from(horseTrainers)
              .where(
                and(
                  eq(horseTrainers.horseId, horses.id),
                  eq(horseTrainers.trainerId, trainerId),
                ),
              ),
          )
        : undefined,
    );
  }

  async findHorse(member: Member, key: { id: string } | { slug: string }) {
    const [row] = await this.db
      .select({ id: horses.id, addedBy: horses.addedBy })
      .from(horses)
      .where(
        and(
          'id' in key ? eq(horses.id, key.id) : eq(horses.slug, key.slug),
          this.horseVisibleTo(member),
        ),
      );
    return row;
  }

  // Newest race first; one row more than asked tells if there is a next page.
  list(horseId: string, query: ListHorseWins) {
    const after = readDateCursor(query.after);
    return this.db
      .select(winColumns)
      .from(horseWins)
      .where(
        and(
          eq(horseWins.horseId, horseId),
          isNull(horseWins.deletedAt),
          after
            ? sql`(${horseWins.raceDate}, ${horseWins.id}) < (${after.date}, ${after.id})`
            : undefined,
        ),
      )
      .orderBy(desc(horseWins.raceDate), desc(horseWins.id))
      .limit(query.limit + 1);
  }

  // A win that is removed, or whose horse is removed or not the member's to see, is simply not found.
  async find(member: Member, id: string) {
    const [row] = await this.db
      .select({ ...winColumns, horseAddedBy: horses.addedBy })
      .from(horseWins)
      .innerJoin(horses, eq(horses.id, horseWins.horseId))
      .where(
        and(
          eq(horseWins.id, id),
          isNull(horseWins.deletedAt),
          this.horseVisibleTo(member),
        ),
      );
    return row;
  }

  // Only the trainer's own, shown horse is touched, even if a permission check were skipped (OWASP API1).
  private onOwnHorse(trainerId: string): SQL {
    return exists(
      this.db
        .select()
        .from(horses)
        .where(
          and(
            eq(horses.id, horseWins.horseId),
            eq(horses.addedBy, trainerId),
            isNull(horses.deletedAt),
          ),
        ),
    );
  }

  // Insert, then catch the error: checking first would let two requests both pass. The lock on the horse makes a horse being renamed or removed at this moment finish first.
  async create(
    trainerId: string,
    horseId: string,
    input: HorseWinInput,
  ): Promise<CreateResult> {
    try {
      return await this.db.transaction(async (tx): Promise<CreateResult> => {
        const [horse] = await tx
          .select({ id: horses.id })
          .from(horses)
          .where(
            and(
              eq(horses.id, horseId),
              eq(horses.addedBy, trainerId),
              isNull(horses.deletedAt),
            ),
          )
          .for('no key update');
        if (!horse) return 'horse-not-found';
        const [row] = await tx
          .insert(horseWins)
          .values({ ...winValues(input), horseId, addedBy: trainerId })
          .returning({ id: horseWins.id });
        return { id: row!.id };
      });
    } catch (error) {
      const refused = refusedSave(error);
      if (refused) return refused;
      throw error;
    }
  }

  async update(
    trainerId: string,
    id: string,
    input: HorseWinInput,
  ): Promise<UpdateResult> {
    try {
      const [row] = await this.db
        .update(horseWins)
        .set(winValues(input))
        .where(
          and(
            eq(horseWins.id, id),
            isNull(horseWins.deletedAt),
            this.onOwnHorse(trainerId),
          ),
        )
        .returning({ id: horseWins.id });
      return row ? 'updated' : 'not-found';
    } catch (error) {
      const refused = refusedSave(error);
      if (refused) return refused;
      throw error;
    }
  }

  // Hidden, not deleted, and written in the admin record in the same step (decision 2).
  hide(trainerId: string, id: string): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(horseWins)
        .set({ deletedAt: sql`now()` })
        .where(
          and(
            eq(horseWins.id, id),
            isNull(horseWins.deletedAt),
            this.onOwnHorse(trainerId),
          ),
        )
        .returning({ id: horseWins.id });
      if (!row) return false;
      await recordAudit(tx, {
        actorId: trainerId,
        action: 'hide',
        targetTable: 'horse_wins',
        targetId: id,
      });
      return true;
    });
  }

  // Hidden rows are kept so the admin can undo a mistake. The same race added again, or a horse already at its limit, refuses it.
  async restore(adminId: string, id: string): Promise<RestoreResult> {
    try {
      return await this.db.transaction(async (tx): Promise<RestoreResult> => {
        const [row] = await tx
          .update(horseWins)
          .set({ deletedAt: null })
          .where(and(eq(horseWins.id, id), isNotNull(horseWins.deletedAt)))
          .returning({ id: horseWins.id });
        if (!row) return 'not-found';
        await recordAudit(tx, {
          actorId: adminId,
          action: 'restore',
          targetTable: 'horse_wins',
          targetId: id,
        });
        return 'restored';
      });
    } catch (error) {
      const refused = refusedSave(error);
      if (refused) return refused;
      throw error;
    }
  }
}
