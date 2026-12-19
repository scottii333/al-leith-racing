import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, isNotNull, isNull, sql } from 'drizzle-orm';
import { recordAudit } from '../audit/audit.repository.js';
import type { Database } from '../database/database.js';
import { pgErrorCode, UNIQUE_VIOLATION } from '../database/errors.js';
import { horses } from '../database/schema/index.js';

export type RestoreResult = 'restored' | 'not-found' | 'same-name';

// Decision 0077: a removed horse is hidden, never erased. Its races are not touched, because every query
// that shows them also asks that their horse is not removed. Its updates stay and name no horse (decision 0091).
@Injectable()
export class HorseRemovalRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // Limited to the trainer who added the horse, so the change is safe even if a permission check were skipped (OWASP API1).
  // The removal and its line in the admin record are saved together, or not at all.
  hide(trainerId: string, id: string): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(horses)
        .set({ deletedAt: sql`now()` })
        .where(
          and(
            eq(horses.id, id),
            eq(horses.addedBy, trainerId),
            isNull(horses.deletedAt),
          ),
        )
        .returning({ id: horses.id });
      if (!row) return false;
      await recordAudit(tx, {
        actorId: trainerId,
        action: 'hide',
        targetTable: 'horses',
        targetId: id,
      });
      return true;
    });
  }

  // The name and link rules count only horses that are not removed, so the database refuses to bring back
  // a horse whose name or link was added again since, and nothing is written (R9).
  async restore(adminId: string, id: string): Promise<RestoreResult> {
    try {
      return await this.db.transaction(async (tx): Promise<RestoreResult> => {
        const [row] = await tx
          .update(horses)
          .set({ deletedAt: null })
          .where(and(eq(horses.id, id), isNotNull(horses.deletedAt)))
          .returning({ id: horses.id });
        if (!row) return 'not-found';
        await recordAudit(tx, {
          actorId: adminId,
          action: 'restore',
          targetTable: 'horses',
          targetId: id,
        });
        return 'restored';
      });
    } catch (error) {
      if (pgErrorCode(error) === UNIQUE_VIOLATION) return 'same-name';
      throw error;
    }
  }
}
