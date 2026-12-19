import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq } from 'drizzle-orm';
import { recordAudit } from '../../audit/audit.repository.js';
import type { Member } from '../../auth/member.js';
import type { Database } from '../../database/database.js';
import { stableFacts } from '../../database/schema/index.js';
import type { StableFactsInput } from './stable-facts.schemas.js';

export type StableFactsRow = typeof stableFacts.$inferSelect;
export type SaveResult =
  | { done: 'missing' }
  | { done: 'conflict' }
  | { done: 'saved'; row: StableFactsRow };

// Each figure's column, and the name the admin record keeps for it (the contract's key, never its value).
const COLUMNS = {
  horsesTotal: 'horsesTotal',
  stables: 'stables',
  countries: 'countries',
  winsTotal: 'winsTotal',
  uaeWins: 'uae.wins',
  uaeRuns: 'uae.runs',
  uaePlacings: 'uae.placings',
  uaePrizeAed: 'uae.prizeAed',
  franceWins: 'europe.franceWins',
  ukWins: 'europe.ukWins',
  europePlacings: 'europe.placings',
  asOf: 'asOf',
} as const satisfies Record<string, string>;

type Figures = Pick<StableFactsRow, keyof typeof COLUMNS>;

function figuresOf(input: StableFactsInput): Figures {
  return {
    horsesTotal: input.horsesTotal,
    stables: input.stables,
    countries: input.countries,
    winsTotal: input.winsTotal,
    uaeWins: input.uae.wins,
    uaeRuns: input.uae.runs,
    uaePlacings: input.uae.placings,
    uaePrizeAed: input.uae.prizeAed,
    franceWins: input.europe.franceWins,
    ukWins: input.europe.ukWins,
    europePlacings: input.europe.placings,
    asOf: input.asOf,
  };
}

@Injectable()
export class StableFactsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async find(): Promise<StableFactsRow | undefined> {
    const [row] = await this.db.select().from(stableFacts);
    return row;
  }

  // The row is locked while it is compared, so two saves with the same version cannot both win. The database moves `version` and `updated_at` itself.
  save(member: Member, input: StableFactsInput): Promise<SaveResult> {
    return this.db.transaction(async (tx) => {
      const [current] = await tx.select().from(stableFacts).for('update');
      if (!current) return { done: 'missing' };
      if (current.version !== input.expectedVersion)
        return { done: 'conflict' };
      const next = figuresOf(input);
      const changed = (Object.keys(COLUMNS) as (keyof Figures)[]).filter(
        (key) => current[key] !== next[key],
      );
      // Saving the same numbers again changes nothing, so it is not written or recorded.
      if (changed.length === 0) return { done: 'saved', row: current };
      const [row] = await tx
        .update(stableFacts)
        .set(next)
        .where(eq(stableFacts.id, current.id))
        .returning();
      await recordAudit(tx, {
        actorId: member.id,
        action: 'update',
        targetTable: 'stable_facts',
        targetId: current.id,
        details: { fields: changed.map((key) => COLUMNS[key]) },
      });
      return { done: 'saved', row: row! };
    });
  }
}
