import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  asc,
  count,
  eq,
  inArray,
  isNotNull,
  isNull,
  like,
  max,
  sql,
} from 'drizzle-orm';
import { recordAudit } from '../../audit/audit.repository.js';
import type { Member } from '../../auth/member.js';
import type { Database, Transaction } from '../../database/database.js';
import {
  contentHorses,
  trainerHorses,
  trainers,
} from '../../database/schema/index.js';
import { slugBase, uniqueSlug } from '../slug.js';
import type {
  TranslatedTrainer,
  TrainerCountry,
} from './trainers-admin.schemas.js';

export const trainerColumns = {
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
  version: trainers.version,
  updatedAt: trainers.updatedAt,
  deletedAt: trainers.deletedAt,
};
export type TrainerRow = Pick<
  typeof trainers.$inferSelect,
  keyof typeof trainerColumns
>;

// The team's own order of countries, as every list shows it (content-api.md, section 2).
const COUNTRY_ORDER = sql`case ${trainers.country} when 'uae' then 1 when 'france' then 2 else 3 end`;

// A place held for a moment while rows swap, above any real place.
const PARKED = 1_000_000;

// Every write that moves a place or adds a trainer takes this lock first, so two at once cannot clash on a place or a link.
async function lock(tx: Transaction) {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtext('content.trainers'))`,
  );
}

@Injectable()
export class ContentTrainersRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // Hidden ones come last in their country, so Reorder and the lists show the shown team first.
  list(): Promise<TrainerRow[]> {
    return this.db
      .select(trainerColumns)
      .from(trainers)
      .orderBy(
        COUNTRY_ORDER,
        sql`${trainers.deletedAt} is not null`,
        asc(trainers.position),
        asc(trainers.id),
      )
      .limit(500);
  }

  async findById(id: string): Promise<TrainerRow | undefined> {
    const [row] = await this.db
      .select(trainerColumns)
      .from(trainers)
      .where(eq(trainers.id, id));
    return row;
  }

  // The horses each trainer trains, in order; a hidden horse is left out.
  async horseIdsOf(trainerIds: string[]): Promise<Map<string, string[]>> {
    const byTrainer = new Map<string, string[]>();
    if (trainerIds.length === 0) return byTrainer;
    const rows = await this.db
      .select({
        trainerId: trainerHorses.trainerId,
        horseId: trainerHorses.horseId,
      })
      .from(trainerHorses)
      .innerJoin(contentHorses, eq(contentHorses.id, trainerHorses.horseId))
      .where(
        and(
          inArray(trainerHorses.trainerId, trainerIds),
          isNull(contentHorses.deletedAt),
        ),
      )
      .orderBy(asc(trainerHorses.trainerId), asc(trainerHorses.position));
    for (const { trainerId, horseId } of rows)
      byTrainer.set(trainerId, [...(byTrainer.get(trainerId) ?? []), horseId]);
    return byTrainer;
  }

  // Runs one change under the lock, in one transaction with its admin record.
  inLock<T>(work: (tx: Transaction) => Promise<T>): Promise<T> {
    return this.db.transaction(async (tx) => {
      await lock(tx);
      return work(tx);
    });
  }

  async find(tx: Transaction, id: string): Promise<TrainerRow | undefined> {
    const [row] = await tx
      .select(trainerColumns)
      .from(trainers)
      .where(eq(trainers.id, id));
    return row;
  }

  async totalTrainers(tx: Transaction): Promise<number> {
    const [row] = await tx.select({ n: count() }).from(trainers);
    return row?.n ?? 0;
  }

  async lastPlace(tx: Transaction, country: string): Promise<number> {
    const [row] = await tx
      .select({ last: max(trainers.position) })
      .from(trainers)
      .where(and(eq(trainers.country, country), isNull(trainers.deletedAt)));
    return row?.last ?? 0;
  }

  // The link is made once from the name; a clash, hidden rows included, gets a number (content-api.md, section 7).
  private async freeSlug(tx: Transaction, name: string): Promise<string> {
    const base = slugBase(name, 'trainer');
    const rows = await tx
      .select({ slug: trainers.slug })
      .from(trainers)
      .where(like(trainers.slug, `${base}%`));
    return uniqueSlug(base, new Set(rows.map((row) => row.slug)));
  }

  async create(
    tx: Transaction,
    member: Member,
    input: TranslatedTrainer,
  ): Promise<string> {
    const place = (await this.lastPlace(tx, input.country)) + 1;
    const [row] = await tx
      .insert(trainers)
      .values({
        ...input,
        slug: await this.freeSlug(tx, input.fullName),
        position: place,
      })
      .returning({ id: trainers.id });
    await recordAudit(tx, {
      actorId: member.id,
      action: 'create',
      targetTable: 'trainers',
      targetId: row!.id,
    });
    return row!.id;
  }

  async update(
    tx: Transaction,
    member: Member,
    id: string,
    version: number,
    values: Partial<typeof trainers.$inferInsert>,
    fields: string[],
  ): Promise<boolean> {
    const [row] = await tx
      .update(trainers)
      .set(values)
      .where(and(eq(trainers.id, id), eq(trainers.version, version)))
      .returning({ id: trainers.id });
    if (!row) return false;
    await recordAudit(tx, {
      actorId: member.id,
      action: 'update',
      targetTable: 'trainers',
      targetId: id,
      details: { fields },
    });
    return true;
  }

  async hide(tx: Transaction, member: Member, row: TrainerRow) {
    await tx
      .update(trainers)
      .set({ deletedAt: sql`now()` })
      .where(eq(trainers.id, row.id));
    await recordAudit(tx, {
      actorId: member.id,
      action: 'hide',
      targetTable: 'trainers',
      targetId: row.id,
    });
    await this.closeGaps(tx, row.country);
  }

  // A restored trainer goes last in the country.
  async restore(tx: Transaction, member: Member, row: TrainerRow) {
    await tx
      .update(trainers)
      .set({
        deletedAt: null,
        position: (await this.lastPlace(tx, row.country)) + 1,
      })
      .where(and(eq(trainers.id, row.id), isNotNull(trainers.deletedAt)));
    await recordAudit(tx, {
      actorId: member.id,
      action: 'restore',
      targetTable: 'trainers',
      targetId: row.id,
    });
  }

  // The shown trainers of a country, in their order.
  shownOf(tx: Transaction, country: string) {
    return tx
      .select({ id: trainers.id, position: trainers.position })
      .from(trainers)
      .where(and(eq(trainers.country, country), isNull(trainers.deletedAt)))
      .orderBy(asc(trainers.position), asc(trainers.id));
  }

  async closeGaps(tx: Transaction, country: string) {
    const shown = await this.shownOf(tx, country);
    await this.place(
      tx,
      shown,
      shown.map((row) => row.id),
    );
  }

  // Saves places 1..n in this order. The places are unique, so every row that moves first steps aside, then takes its place; a row already in place keeps its version.
  async place(
    tx: Transaction,
    current: { id: string; position: number }[],
    orderedIds: string[],
  ): Promise<boolean> {
    const was = new Map(current.map((row) => [row.id, row.position]));
    const moving = orderedIds
      .map((id, index) => ({ id, to: index + 1 }))
      .filter(({ id, to }) => was.get(id) !== to);
    for (const { id, to } of moving)
      await tx
        .update(trainers)
        .set({ position: PARKED + to })
        .where(eq(trainers.id, id));
    for (const { id, to } of moving)
      await tx
        .update(trainers)
        .set({ position: to })
        .where(eq(trainers.id, id));
    return moving.length > 0;
  }

  async reorder(
    tx: Transaction,
    member: Member,
    country: TrainerCountry,
    ids: string[],
  ) {
    const shown = await this.shownOf(tx, country);
    const shownIds = new Set(shown.map((row) => row.id));
    if (ids.length !== shownIds.size || ids.some((id) => !shownIds.has(id)))
      return 'mismatch' as const;
    if (!(await this.place(tx, shown, ids))) return 'unchanged' as const;
    await recordAudit(tx, {
      actorId: member.id,
      action: 'reorder',
      targetTable: 'trainers',
      targetId: ids[0]!,
      details: { country, count: ids.length },
    });
    return 'saved' as const;
  }

  // A shown horse by id; the ones that are not found are not shown or do not exist.
  async shownHorseCount(tx: Transaction, horseIds: string[]): Promise<number> {
    if (horseIds.length === 0) return 0;
    const [row] = await tx
      .select({ n: count() })
      .from(contentHorses)
      .where(
        and(
          inArray(contentHorses.id, horseIds),
          isNull(contentHorses.deletedAt),
        ),
      );
    return row?.n ?? 0;
  }

  async horseIdsInTx(tx: Transaction, trainerId: string): Promise<string[]> {
    const rows = await tx
      .select({ horseId: trainerHorses.horseId })
      .from(trainerHorses)
      .innerJoin(contentHorses, eq(contentHorses.id, trainerHorses.horseId))
      .where(
        and(
          eq(trainerHorses.trainerId, trainerId),
          isNull(contentHorses.deletedAt),
        ),
      )
      .orderBy(asc(trainerHorses.position));
    return rows.map((row) => row.horseId);
  }

  // The new list replaces the old one; the trainer's own row is touched so its version moves.
  async setHorses(
    tx: Transaction,
    member: Member,
    id: string,
    version: number,
    horseIds: string[],
  ): Promise<boolean> {
    const [row] = await tx
      .update(trainers)
      .set({ slug: trainers.slug })
      .where(and(eq(trainers.id, id), eq(trainers.version, version)))
      .returning({ id: trainers.id });
    if (!row) return false;
    await tx.delete(trainerHorses).where(eq(trainerHorses.trainerId, id));
    if (horseIds.length > 0)
      await tx.insert(trainerHorses).values(
        horseIds.map((horseId, index) => ({
          trainerId: id,
          horseId,
          position: index + 1,
        })),
      );
    await recordAudit(tx, {
      actorId: member.id,
      action: 'update',
      targetTable: 'trainers',
      targetId: id,
      details: { fields: ['horses'] },
    });
    return true;
  }
}
