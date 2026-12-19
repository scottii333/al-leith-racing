import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, inArray, isNull, sql } from 'drizzle-orm';
import type { Database, Transaction } from '../database/database.js';
import { updateMedia, updates } from '../database/schema/index.js';
import {
  planMedia,
  sameFiles,
  type EditedFile,
  type PlannedFile,
} from './update-edit-plan.js';

export type EditInput = {
  horseId: string | null;
  feeling: string | null;
  description: string | null;
  media: EditedFile[];
};

// 'bad-media': a kept file is not this update's, is listed twice, or a new key is already in use.
export type EditResult = 'saved' | 'not-found' | 'bad-media';

// The one place that changes a posted update. Everything happens in one transaction on a locked row,
// so two edits at once cannot mix their files or positions.
@Injectable()
export class UpdateEditsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  edit(trainerId: string, id: string, input: EditInput): Promise<EditResult> {
    return this.db.transaction(async (tx) => {
      const [current] = await tx
        .select({
          horseId: updates.horseId,
          feeling: updates.feeling,
          description: updates.description,
        })
        .from(updates)
        .where(
          and(
            eq(updates.id, id),
            eq(updates.trainerId, trainerId),
            isNull(updates.deletedAt),
          ),
        )
        .for('update');
      if (!current) return 'not-found';
      const stored = await tx
        .select()
        .from(updateMedia)
        .where(
          and(eq(updateMedia.updateId, id), eq(updateMedia.status, 'ready')),
        )
        .orderBy(asc(updateMedia.position));
      const rows = planMedia(stored, input.media);
      if (!rows || (await keyInUse(tx, input.media))) return 'bad-media';
      const filesChanged = !sameFiles(stored, input.media);
      const wordsChanged =
        current.horseId !== input.horseId ||
        current.feeling !== input.feeling ||
        current.description !== input.description;
      if (!filesChanged && !wordsChanged) return 'saved';
      await tx
        .update(updates)
        .set({
          horseId: input.horseId,
          feeling: input.feeling,
          description: input.description,
          editedAt: sql`now()`,
        })
        .where(eq(updates.id, id));
      if (filesChanged) await replaceFiles(tx, id, rows);
      return 'saved';
    });
  }
}

// A new file's name must not be in any update yet, not even this one: a kept file is named by its id.
async function keyInUse(tx: Transaction, media: EditedFile[]) {
  const keys = media.flatMap((item) => ('key' in item ? [item.key] : []));
  if (keys.length === 0) return false;
  const used = await tx
    .select({ id: updateMedia.id })
    .from(updateMedia)
    .where(inArray(updateMedia.mediaKey, keys));
  return used.length > 0;
}

// Positions are unique, so the old rows go first and the final list goes in as 1..n; the files in storage stay.
async function replaceFiles(
  tx: Transaction,
  updateId: string,
  rows: PlannedFile[],
) {
  await tx.delete(updateMedia).where(eq(updateMedia.updateId, updateId));
  await tx
    .insert(updateMedia)
    .values(rows.map((row) => ({ ...row, updateId, status: 'ready' })));
}
