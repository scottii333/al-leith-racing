import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  asc,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  sql,
} from 'drizzle-orm';
import { recordAudit } from '../audit/audit.repository.js';
import type { Member } from '../auth/member.js';
import { readDateCursor } from '../common/date-cursor.js';
import type { Database } from '../database/database.js';
import {
  FOREIGN_KEY_VIOLATION,
  pgErrorCode,
  UNIQUE_VIOLATION,
} from '../database/errors.js';
import {
  contentHorses,
  trainers,
  wins,
  winTrainers,
} from '../database/schema/index.js';
import { notifyMembers } from '../notifications/notifications.repository.js';
import type { CreateWin, ListWins } from './wins.schemas.js';

const winColumns = {
  id: wins.id,
  slug: wins.slug,
  raceDate: wins.raceDate,
  country: wins.country,
  grade: wins.grade,
  surface: wins.surface,
  winningTime: wins.winningTime,
  raceNameEn: wins.raceNameEn,
  raceNameAr: wins.raceNameAr,
  racecourseEn: wins.racecourseEn,
  racecourseAr: wins.racecourseAr,
  categoryEn: wins.categoryEn,
  categoryAr: wins.categoryAr,
  distanceEn: wins.distanceEn,
  distanceAr: wins.distanceAr,
  jockeyEn: wins.jockeyEn,
  jockeyAr: wins.jockeyAr,
  reportEn: wins.reportEn,
  reportAr: wins.reportAr,
  photoAltEn: wins.photoAltEn,
  photoAltAr: wins.photoAltAr,
  horseSlug: contentHorses.slug,
  horseName: contentHorses.name,
};

@Injectable()
export class WinsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  private selectWins() {
    return this.db
      .select(winColumns)
      .from(wins)
      .innerJoin(contentHorses, eq(contentHorses.id, wins.horseId));
  }

  // Newest first, as on the Wins page; a removed win is never shown.
  list(query: ListWins) {
    const after = readDateCursor(query.after);
    return this.selectWins()
      .where(
        and(
          isNull(wins.deletedAt),
          after
            ? sql`(${wins.raceDate}, ${wins.id}) < (${after.date}, ${after.id})`
            : undefined,
        ),
      )
      .orderBy(desc(wins.raceDate), desc(wins.id))
      .limit(query.limit + 1);
  }

  async findBySlug(slug: string) {
    const [row] = await this.selectWins().where(
      and(eq(wins.slug, slug), isNull(wins.deletedAt)),
    );
    return row;
  }

  trainersOf(winIds: string[]) {
    if (winIds.length === 0) return Promise.resolve([]);
    return this.db
      .select({
        winId: winTrainers.winId,
        id: trainers.id,
        fullName: trainers.fullName,
      })
      .from(winTrainers)
      .innerJoin(trainers, eq(trainers.id, winTrainers.trainerId))
      .where(
        and(inArray(winTrainers.winId, winIds), isNull(trainers.deletedAt)),
      )
      .orderBy(asc(trainers.position), asc(trainers.id));
  }

  // The win, its trainers and every member's notification are saved together, or not at all.
  async create(member: Member, input: CreateWin): Promise<string> {
    const { trainerIds, ...win } = input;
    try {
      return await this.db.transaction(async (tx) => {
        const [row] = await tx
          .insert(wins)
          .values(win)
          .returning({ id: wins.id });
        const winId = row!.id;
        if (trainerIds.length > 0)
          await tx.insert(winTrainers).values(
            [...new Set(trainerIds)].map((trainerId) => ({
              winId,
              trainerId,
            })),
          );
        await notifyMembers(tx, { kind: 'newWin', winId, actorId: member.id });
        return winId;
      });
    } catch (error) {
      const code = pgErrorCode(error);
      if (code === UNIQUE_VIOLATION)
        throw new ConflictException('A win with this link already exists');
      if (code === FOREIGN_KEY_VIOLATION)
        throw new BadRequestException('Unknown horse or trainer');
      throw error;
    }
  }

  // Hidden, not deleted, and written in the admin record in the same step (decision 2).
  hide(member: Member, id: string): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(wins)
        .set({ deletedAt: sql`now()` })
        .where(and(eq(wins.id, id), isNull(wins.deletedAt)))
        .returning({ id: wins.id });
      if (!row) return false;
      await recordAudit(tx, {
        actorId: member.id,
        action: 'hide',
        targetTable: 'wins',
        targetId: id,
      });
      return true;
    });
  }

  // Hidden rows are kept so the admin can undo a mistake (database.md, section 8).
  restore(member: Member, id: string): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(wins)
        .set({ deletedAt: null })
        .where(and(eq(wins.id, id), isNotNull(wins.deletedAt)))
        .returning({ id: wins.id });
      if (!row) return false;
      await recordAudit(tx, {
        actorId: member.id,
        action: 'restore',
        targetTable: 'wins',
        targetId: id,
      });
      return true;
    });
  }

  async slugOf(id: string): Promise<string | undefined> {
    const [row] = await this.db
      .select({ slug: wins.slug })
      .from(wins)
      .where(eq(wins.id, id));
    return row?.slug;
  }
}
