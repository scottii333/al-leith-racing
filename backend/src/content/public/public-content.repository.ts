import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, desc, eq, isNull, sql } from 'drizzle-orm';
import type { Database } from '../../database/database.js';
import {
  contentHorses,
  stableFacts,
  trainerHorses,
  trainers,
  wins,
  winTrainers,
} from '../../database/schema/index.js';

// Only these columns leave the server, never `select *` (OWASP API3). The row ids and the public facts are all there is: no account, no email.
const trainerColumns = {
  id: trainers.id,
  slug: trainers.slug,
  fullName: trainers.fullName,
  fullNameAr: trainers.fullNameAr,
  country: trainers.country,
  knownFor: trainers.knownFor,
  bioEn: trainers.bioEn,
  bioAr: trainers.bioAr,
  photoKey: trainers.photoKey,
  photoAltEn: trainers.photoAltEn,
  photoAltAr: trainers.photoAltAr,
  position: trainers.position,
};

const horseColumns = {
  id: contentHorses.id,
  slug: contentHorses.slug,
  name: contentHorses.name,
  bredIn: contentHorses.bredIn,
};

const winColumns = {
  id: wins.id,
  slug: wins.slug,
  raceDate: wins.raceDate,
  country: wins.country,
  grade: wins.grade,
  surface: wins.surface,
  goingEn: wins.goingEn,
  goingAr: wins.goingAr,
  winningTime: wins.winningTime,
  odds: wins.odds,
  horseId: wins.horseId,
  otherTrainerEn: wins.otherTrainerEn,
  otherTrainerAr: wins.otherTrainerAr,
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
  marginEn: wins.marginEn,
  marginAr: wins.marginAr,
  fieldSize: wins.fieldSize,
  prizeAed: wins.prizeAed,
  reportEn: wins.reportEn,
  reportAr: wins.reportAr,
  photoKey: wins.photoKey,
  photoAltEn: wins.photoAltEn,
  photoAltAr: wins.photoAltAr,
  photoFocusX: wins.photoFocusX,
  newsPhotoKey: wins.newsPhotoKey,
  newsPhotoAltEn: wins.newsPhotoAltEn,
  newsPhotoAltAr: wins.newsPhotoAltAr,
};

// The Team page lists the UAE first, then France, then the UK; the C collation sorts the same on every server.
const COUNTRY_ORDER = sql`case ${trainers.country} when 'uae' then 1 when 'france' then 2 else 3 end`;

@Injectable()
export class PublicContentRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // The newest change and the number of rows, hidden ones too, so hiding or bringing back always moves the tag. The time is kept as text to keep every digit.
  async fingerprint(): Promise<{ latest: string; rows: number }> {
    const result = await this.db.execute<{
      latest: string | null;
      rows: string;
    }>(sql`
      select max(changed)::text as latest, sum(n)::text as rows from (
        select max(updated_at) as changed, count(*) as n from content.trainers
        union all select max(updated_at), count(*) from content.horses
        union all select max(updated_at), count(*) from content.wins
        union all select max(updated_at), count(*) from content.stable_facts
        union all select null, count(*) from content.trainer_horses
        union all select null, count(*) from content.win_trainers
      ) as parts`);
    const row = result.rows[0]!;
    return { latest: row.latest ?? '', rows: Number(row.rows) };
  }

  trainers() {
    return this.db
      .select(trainerColumns)
      .from(trainers)
      .where(isNull(trainers.deletedAt))
      .orderBy(COUNTRY_ORDER, asc(trainers.position), asc(trainers.id));
  }

  // Only shown horses, in the order the admin chose for each trainer.
  trainerHorses() {
    return this.db
      .select({
        trainerId: trainerHorses.trainerId,
        horseId: trainerHorses.horseId,
      })
      .from(trainerHorses)
      .innerJoin(
        contentHorses,
        and(
          eq(contentHorses.id, trainerHorses.horseId),
          isNull(contentHorses.deletedAt),
        ),
      )
      .orderBy(asc(trainerHorses.trainerId), asc(trainerHorses.position));
  }

  horses() {
    return this.db
      .select(horseColumns)
      .from(contentHorses)
      .where(isNull(contentHorses.deletedAt))
      .orderBy(
        sql`lower(${contentHorses.name}) collate "C"`,
        asc(contentHorses.id),
      );
  }

  // A win whose horse is hidden is left out too: the app could not show it.
  wins() {
    return this.db
      .select(winColumns)
      .from(wins)
      .innerJoin(
        contentHorses,
        and(
          eq(contentHorses.id, wins.horseId),
          isNull(contentHorses.deletedAt),
        ),
      )
      .where(isNull(wins.deletedAt))
      .orderBy(desc(wins.raceDate), desc(wins.id));
  }

  // A win's shown trainers, in the Team page's order.
  winTrainers() {
    return this.db
      .select({ winId: winTrainers.winId, trainerId: winTrainers.trainerId })
      .from(winTrainers)
      .innerJoin(
        trainers,
        and(eq(trainers.id, winTrainers.trainerId), isNull(trainers.deletedAt)),
      )
      .orderBy(
        asc(winTrainers.winId),
        COUNTRY_ORDER,
        asc(trainers.position),
        asc(trainers.id),
      );
  }

  async stableFacts() {
    const [row] = await this.db.select().from(stableFacts);
    return row;
  }
}
