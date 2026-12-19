import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, count, eq, isNull, like, sql } from 'drizzle-orm';
import { recordAudit } from '../../audit/audit.repository.js';
import type { Member } from '../../auth/member.js';
import type { Database } from '../../database/database.js';
import {
  pgConstraint,
  pgErrorCode,
  UNIQUE_VIOLATION,
} from '../../database/errors.js';
import { contentHorses, wins } from '../../database/schema/index.js';
import { slugBase, uniqueSlug } from '../slug.js';
import {
  horseInUse,
  limitReached,
  nameTaken,
  versionConflict,
} from './content-horses.errors.js';
import {
  MAX_CONTENT_HORSES,
  type CreateContentHorse,
  type UpdateContentHorse,
} from './content-horses.schemas.js';

// Explicit columns, so a column added later never leaks into an answer by accident.
const columns = {
  id: contentHorses.id,
  slug: contentHorses.slug,
  name: contentHorses.name,
  bredIn: contentHorses.bredIn,
  deletedAt: contentHorses.deletedAt,
  version: contentHorses.version,
  updatedAt: contentHorses.updatedAt,
};

type Row = {
  id: string;
  slug: string;
  name: string;
  bredIn: string | null;
  deletedAt: Date | null;
  version: number;
  updatedAt: Date;
};

export type AdminContentHorse = ReturnType<typeof toItem>;

function toItem(row: Row) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    bredIn: row.bredIn,
    hidden: row.deletedAt !== null,
    version: row.version,
    updatedAt: row.updatedAt.toISOString(),
  };
}

// Two admins making a horse at once must not both pass the count or pick the same link.
const CREATE_LOCK = sql`select pg_advisory_xact_lock(hashtext('content.horses'))`;

@Injectable()
export class ContentHorsesRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // Every horse, hidden ones too, A to Z whatever the capitals; the whole set is a few hundred rows at most.
  async list() {
    const rows = await this.db
      .select(columns)
      .from(contentHorses)
      .orderBy(asc(sql`lower(${contentHorses.name})`), asc(contentHorses.id))
      .limit(MAX_CONTENT_HORSES);
    return { items: rows.map(toItem), total: rows.length };
  }

  create(
    member: Member,
    input: CreateContentHorse,
  ): Promise<AdminContentHorse> {
    return this.write(() =>
      this.db.transaction(async (tx) => {
        await tx.execute(CREATE_LOCK);
        const [total] = await tx.select({ n: count() }).from(contentHorses);
        if ((total?.n ?? 0) >= MAX_CONTENT_HORSES) throw limitReached();
        // Links are unique over hidden rows too, so a restore can never clash.
        const base = slugBase(input.name, 'horse');
        const used = await tx
          .select({ slug: contentHorses.slug })
          .from(contentHorses)
          .where(like(contentHorses.slug, `${base}%`));
        const [row] = await tx
          .insert(contentHorses)
          .values({
            slug: uniqueSlug(base, new Set(used.map((r) => r.slug))),
            name: input.name,
            bredIn: input.bredIn,
          })
          .returning(columns);
        await recordAudit(tx, {
          actorId: member.id,
          action: 'create',
          targetTable: 'horses',
          targetId: row!.id,
        });
        return toItem(row!);
      }),
    );
  }

  // The row is locked while it is compared, so two saves of the same version cannot both win.
  update(
    member: Member,
    id: string,
    input: UpdateContentHorse,
  ): Promise<AdminContentHorse | undefined> {
    return this.write(() =>
      this.db.transaction(async (tx) => {
        const [current] = await tx
          .select(columns)
          .from(contentHorses)
          .where(eq(contentHorses.id, id))
          .for('update');
        if (!current) return undefined;
        if (current.version !== input.expectedVersion) throw versionConflict();
        const fields = [
          current.name !== input.name && 'name',
          current.bredIn !== input.bredIn && 'bredIn',
        ].filter((field) => field !== false);
        // Nothing changed: no new version and no line in the record.
        if (fields.length === 0) return toItem(current);
        const [row] = await tx
          .update(contentHorses)
          .set({ name: input.name, bredIn: input.bredIn })
          .where(eq(contentHorses.id, id))
          .returning(columns);
        await recordAudit(tx, {
          actorId: member.id,
          action: 'update',
          targetTable: 'horses',
          targetId: id,
          details: { fields },
        });
        return toItem(row!);
      }),
    );
  }

  // False when there is no such horse. Hiding a hidden one is fine and writes nothing.
  hide(member: Member, id: string): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [current] = await tx
        .select(columns)
        .from(contentHorses)
        .where(eq(contentHorses.id, id))
        .for('update');
      if (!current) return false;
      if (current.deletedAt) return true;
      // A win in the public list needs its horse, so the admin hides the win first.
      const [used] = await tx
        .select({ id: wins.id })
        .from(wins)
        .where(and(eq(wins.horseId, id), isNull(wins.deletedAt)))
        .limit(1);
      if (used) throw horseInUse();
      await tx
        .update(contentHorses)
        .set({ deletedAt: sql`now()` })
        .where(eq(contentHorses.id, id));
      await recordAudit(tx, {
        actorId: member.id,
        action: 'hide',
        targetTable: 'horses',
        targetId: id,
      });
      return true;
    });
  }

  // False when there is no such horse. Bringing back a shown one is fine and writes nothing.
  restore(member: Member, id: string): Promise<boolean> {
    return this.write(() =>
      this.db.transaction(async (tx) => {
        const [current] = await tx
          .select(columns)
          .from(contentHorses)
          .where(eq(contentHorses.id, id))
          .for('update');
        if (!current) return false;
        if (!current.deletedAt) return true;
        await tx
          .update(contentHorses)
          .set({ deletedAt: null })
          .where(eq(contentHorses.id, id));
        await recordAudit(tx, {
          actorId: member.id,
          action: 'restore',
          targetTable: 'horses',
          targetId: id,
        });
        return true;
      }),
    );
  }

  // The database repeats the one-shown-name rule, so a clash that slips past is still told as name_taken.
  private async write<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      if (
        pgErrorCode(error) === UNIQUE_VIOLATION &&
        pgConstraint(error) === 'content_horses_name_lower_key'
      )
        throw nameTaken();
      throw error;
    }
  }
}
