import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { readDateCursor } from '../common/date-cursor.js';
import type { Database } from '../database/database.js';
import {
  contentHorses,
  trainers,
  wins,
  winTrainers,
} from '../database/schema/index.js';
import type { ListWins } from './wins.schemas.js';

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
}
