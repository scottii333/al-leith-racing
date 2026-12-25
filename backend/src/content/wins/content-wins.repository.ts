import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, count, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { recordAudit } from '../../audit/audit.repository.js';
import type { Member } from '../../auth/member.js';
import type { Database, Transaction } from '../../database/database.js';
import { pgConstraint } from '../../database/errors.js';
import {
  contentHorses,
  trainers,
  wins,
  winTrainers,
} from '../../database/schema/index.js';
import { notifyMembers } from '../../notifications/notifications.repository.js';
import { slugBase, slugCandidate } from '../slug.js';
import { referenceNotFound, winConflict } from './content-win-errors.js';
import type { TranslatedWin } from './content-wins.schemas.js';
import { isWinNews } from './win-news.js';

// Content is a few dozen rows, so the admin lists hold it all (contract, section 4); the totals cap what a wrong script can add (section 5).
export const MAX_LISTED = 500;
export const MAX_WINS = 2000;
const SLUG_TRIES = 5;

export type WinRow = typeof wins.$inferSelect;
export type PhotoField = 'photo' | 'newsPhoto';

// Countries in the order of the Team page, then the owner's order inside each.
const trainerOrder = [
  sql`case ${trainers.country} when 'uae' then 1 when 'france' then 2 else 3 end`,
  asc(trainers.position),
  asc(trainers.id),
];

const sameList = (a: string[], b: string[]) =>
  a.length === b.length && a.every((id) => b.includes(id));

type Fields = Omit<TranslatedWin, 'trainerIds'>;
type UpdateWin = TranslatedWin & { expectedVersion: number };

@Injectable()
export class ContentWinsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // Newest first, hidden ones too (contract, section 2).
  listAll(): Promise<WinRow[]> {
    return this.db
      .select()
      .from(wins)
      .orderBy(desc(wins.raceDate), desc(wins.id))
      .limit(MAX_LISTED);
  }

  async total(): Promise<number> {
    const [row] = await this.db.select({ n: count() }).from(wins);
    return row!.n;
  }

  async find(id: string): Promise<WinRow | undefined> {
    const [row] = await this.db.select().from(wins).where(eq(wins.id, id));
    return row;
  }

  // Only trainers still shown, so a hidden trainer never appears in a win.
  async trainerIdsOf(winIds: string[]): Promise<Map<string, string[]>> {
    const byWin = new Map<string, string[]>();
    if (winIds.length === 0) return byWin;
    const links = await this.db
      .select({ winId: winTrainers.winId, trainerId: trainers.id })
      .from(winTrainers)
      .innerJoin(trainers, eq(trainers.id, winTrainers.trainerId))
      .where(
        and(inArray(winTrainers.winId, winIds), isNull(trainers.deletedAt)),
      )
      .orderBy(...trainerOrder);
    for (const { winId, trainerId } of links)
      byWin.set(winId, [...(byWin.get(winId) ?? []), trainerId]);
    return byWin;
  }

  // The win, its trainers, its admin-record line and any notifications are saved together, or not at all.
  async create(member: Member, input: TranslatedWin): Promise<string> {
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await this.db.transaction((tx) =>
          this.insertWin(tx, member, input, attempt),
        );
      } catch (error) {
        const constraint = pgConstraint(error);
        if (constraint === 'wins_duplicate_key')
          throw winConflict('win_exists');
        // Two wins made at once can pick the same link: try the next number.
        if (constraint === 'wins_slug_key' && attempt < SLUG_TRIES) continue;
        throw error;
      }
    }
  }

  private async insertWin(
    tx: Transaction,
    member: Member,
    input: TranslatedWin,
    attempt: number,
  ): Promise<string> {
    const { trainerIds, ...fields } = input;
    const [total] = await tx.select({ n: count() }).from(wins);
    if (total!.n >= MAX_WINS) throw winConflict('limit_reached');
    const horse = await this.shownHorse(tx, fields.horseId);
    await this.checkTrainers(tx, trainerIds);
    const base = slugBase(
      `${horse.name} ${fields.raceNameEn} ${fields.raceDate.slice(0, 4)}`,
      'win',
    );
    const news = isWinNews(fields.raceDate);
    const [row] = await tx
      .insert(wins)
      .values({
        ...fields,
        slug: slugCandidate(base, attempt),
        // The push to phones with no account takes any new unmarked win, so an old one is marked at once (decision 0112).
        visitorsPushedAt: news ? null : sql`now()`,
      })
      .returning({ id: wins.id });
    const winId = row!.id;
    await this.linkTrainers(tx, winId, trainerIds);
    await recordAudit(tx, {
      actorId: member.id,
      action: 'create',
      targetTable: 'wins',
      targetId: winId,
    });
    if (news)
      await notifyMembers(tx, { kind: 'newWin', winId, actorId: member.id });
    return winId;
  }

  // The whole item replaces the stored one, but only when the admin saw the latest version. Returns undefined when the win is not there.
  async update(
    member: Member,
    id: string,
    input: UpdateWin,
  ): Promise<WinRow | undefined> {
    try {
      return await this.db.transaction(async (tx) => {
        const current = await this.lock(tx, id);
        if (!current) return undefined;
        if (current.version !== input.expectedVersion)
          throw winConflict('version_conflict');
        const { trainerIds, expectedVersion: _, ...fields } = input;
        const stored = (await this.trainerIdsIn(tx, id)) ?? [];
        this.checkKept(current, fields);
        const changed = changedFields(current, fields);
        const trainersChanged = !sameList(stored, trainerIds);
        if (trainersChanged) changed.push('trainerIds');
        if (changed.length === 0) return current;
        if (fields.horseId !== current.horseId)
          await this.shownHorse(tx, fields.horseId);
        if (trainersChanged) {
          await this.checkTrainers(tx, trainerIds);
          await tx.delete(winTrainers).where(eq(winTrainers.winId, id));
          await this.linkTrainers(tx, id, trainerIds);
        }
        const [saved] = await tx
          .update(wins)
          .set(fields)
          .where(eq(wins.id, id))
          .returning();
        await recordAudit(tx, {
          actorId: member.id,
          action: 'update',
          targetTable: 'wins',
          targetId: id,
          details: { fields: changed },
        });
        return saved!;
      });
    } catch (error) {
      if (pgConstraint(error) === 'wins_duplicate_key')
        throw winConflict('win_exists');
      throw error;
    }
  }

  // An old win may have no report yet, but once it has one it stays; a photo always keeps its description (accessibility).
  private checkKept(current: WinRow, fields: Fields) {
    if (current.reportEn !== null && fields.reportEn === null)
      throw new BadRequestException('The report cannot be emptied');
    if (current.photoKey && fields.photoAltEn === null)
      throw new BadRequestException('The photo needs its description');
    if (current.newsPhotoKey && fields.newsPhotoAltEn === null)
      throw new BadRequestException('The second photo needs its description');
  }

  // Hiding twice is fine: the second call changes nothing and records nothing.
  async hide(member: Member, id: string): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const current = await this.lock(tx, id);
      if (!current) return false;
      if (current.deletedAt !== null) return true;
      await tx
        .update(wins)
        .set({ deletedAt: sql`now()` })
        .where(eq(wins.id, id));
      await recordAudit(tx, {
        actorId: member.id,
        action: 'hide',
        targetTable: 'wins',
        targetId: id,
      });
      return true;
    });
  }

  // A win comes back only with a shown horse; restoring a shown win changes nothing.
  async restore(member: Member, id: string): Promise<boolean> {
    try {
      return await this.db.transaction(async (tx) => {
        const current = await this.lock(tx, id);
        if (!current) return false;
        if (current.deletedAt === null) return true;
        const [horse] = await tx
          .select({ hidden: contentHorses.deletedAt })
          .from(contentHorses)
          .where(eq(contentHorses.id, current.horseId));
        if (horse?.hidden) throw winConflict('horse_hidden');
        await tx.update(wins).set({ deletedAt: null }).where(eq(wins.id, id));
        await recordAudit(tx, {
          actorId: member.id,
          action: 'restore',
          targetTable: 'wins',
          targetId: id,
        });
        return true;
      });
    } catch (error) {
      if (pgConstraint(error) === 'wins_duplicate_key')
        throw winConflict('win_exists');
      throw error;
    }
  }

  // Sets or clears one of the two photos. The description must exist before a photo does.
  async setPhoto(
    member: Member,
    id: string,
    field: PhotoField,
    key: string | null,
  ): Promise<WinRow | undefined> {
    return this.db.transaction(async (tx) => {
      const current = await this.lock(tx, id);
      if (!current) return undefined;
      const [stored, alt] =
        field === 'photo'
          ? [current.photoKey, current.photoAltEn]
          : [current.newsPhotoKey, current.newsPhotoAltEn];
      if (key !== null && alt === null) throw winConflict('alt_required');
      if (stored === key) return current;
      const [saved] = await tx
        .update(wins)
        .set(field === 'photo' ? { photoKey: key } : { newsPhotoKey: key })
        .where(eq(wins.id, id))
        .returning();
      await recordAudit(tx, {
        actorId: member.id,
        action: 'update',
        targetTable: 'wins',
        targetId: id,
        details: { fields: [field] },
      });
      return saved!;
    });
  }

  // One admin at a time changes a win, so the version check and the save cannot interleave.
  private async lock(tx: Transaction, id: string): Promise<WinRow | undefined> {
    const [row] = await tx
      .select()
      .from(wins)
      .where(eq(wins.id, id))
      .for('update');
    return row;
  }

  private async trainerIdsIn(tx: Transaction, winId: string) {
    const links = await tx
      .select({ id: winTrainers.trainerId })
      .from(winTrainers)
      .innerJoin(trainers, eq(trainers.id, winTrainers.trainerId))
      .where(and(eq(winTrainers.winId, winId), isNull(trainers.deletedAt)));
    return links.map((link) => link.id);
  }

  private async shownHorse(tx: Transaction, id: string) {
    const [horse] = await tx
      .select({ name: contentHorses.name })
      .from(contentHorses)
      .where(and(eq(contentHorses.id, id), isNull(contentHorses.deletedAt)));
    if (!horse) throw referenceNotFound();
    return horse;
  }

  private async checkTrainers(tx: Transaction, ids: string[]) {
    if (ids.length === 0) return;
    const shown = await tx
      .select({ id: trainers.id })
      .from(trainers)
      .where(and(inArray(trainers.id, ids), isNull(trainers.deletedAt)));
    if (shown.length !== ids.length) throw referenceNotFound();
  }

  private async linkTrainers(tx: Transaction, winId: string, ids: string[]) {
    if (ids.length === 0) return;
    await tx
      .insert(winTrainers)
      .values(ids.map((trainerId) => ({ winId, trainerId })));
  }
}

// The names of the fields that really changed, never their values (decision 0066).
function changedFields(current: WinRow, fields: Fields): string[] {
  return (Object.keys(fields) as (keyof Fields)[]).filter(
    (key) => (current[key] ?? null) !== fields[key],
  );
}
