import { count, eq, inArray, sql } from 'drizzle-orm';
import type { Database, Transaction } from '../database.js';
import {
  contentHorses,
  stableFacts,
  trainerHorses,
  trainers,
  wins,
  winTrainers,
} from '../schema/index.js';
import {
  SEED_HORSES,
  SEED_STABLE_FACTS,
  SEED_TRAINERS,
  SEED_WINS,
} from './content-seed.data.js';

// Any number: it only has to be the same for every run of this command.
const CONTENT_SEED_LOCK = 4_101_003;

export type ContentSeedResult = {
  horses: number;
  trainers: number;
  wins: number;
  stableFacts: boolean;
};

type Rows = { id: string; slug: string }[];
const idsBySlug = (rows: Rows) => new Map(rows.map((r) => [r.slug, r.id]));

// Adds what is missing and leaves everything else alone, so the admin's edits survive a second run. With `overwrite` it sets the listed words and figures back to the seed's, never touching photos, order or hidden state.
export async function seedContent(
  db: Database | Transaction,
  { overwrite = false }: { overwrite?: boolean } = {},
): Promise<ContentSeedResult> {
  return db.transaction(async (tx) => {
    // Two runs at the same moment wait for each other, so both cannot see the same row as missing.
    await tx.execute(sql`select pg_advisory_xact_lock(${CONTENT_SEED_LOCK})`);
    const added = { horses: 0, trainers: 0, wins: 0 };

    const horseRows = await tx
      .insert(contentHorses)
      .values(SEED_HORSES)
      .onConflictDoNothing()
      .returning({ id: contentHorses.id });
    added.horses = horseRows.length;
    if (overwrite)
      for (const horse of SEED_HORSES)
        await tx
          .update(contentHorses)
          .set({ name: horse.name, bredIn: horse.bredIn })
          .where(eq(contentHorses.slug, horse.slug));
    const horseIds = idsBySlug(
      await tx
        .select({ id: contentHorses.id, slug: contentHorses.slug })
        .from(contentHorses)
        .where(
          inArray(
            contentHorses.slug,
            SEED_HORSES.map((h) => h.slug),
          ),
        ),
    );

    const trainerWords = (t: (typeof SEED_TRAINERS)[number]) => ({
      fullName: t.fullName,
      fullNameAr: t.fullNameAr,
      country: t.country,
      knownFor: t.knownFor,
      bioEn: t.bioEn,
      bioAr: t.bioAr,
      photoAltEn: t.photoAltEn,
      photoAltAr: t.photoAltAr,
    });
    const trainerRows = await tx
      .insert(trainers)
      .values(
        SEED_TRAINERS.map((t) => ({
          slug: t.slug,
          position: t.position,
          ...trainerWords(t),
        })),
      )
      .onConflictDoNothing()
      .returning({ id: trainers.id });
    added.trainers = trainerRows.length;
    if (overwrite)
      for (const t of SEED_TRAINERS)
        await tx
          .update(trainers)
          .set(trainerWords(t))
          .where(eq(trainers.slug, t.slug));
    const trainerIds = idsBySlug(
      await tx
        .select({ id: trainers.id, slug: trainers.slug })
        .from(trainers)
        .where(
          inArray(
            trainers.slug,
            SEED_TRAINERS.map((t) => t.slug),
          ),
        ),
    );

    // A trainer's horses are filled in once; after that the admin's list is theirs.
    for (const t of SEED_TRAINERS) {
      const trainerId = trainerIds.get(t.slug);
      if (!trainerId) continue;
      const [linked] = await tx
        .select({ n: count() })
        .from(trainerHorses)
        .where(eq(trainerHorses.trainerId, trainerId));
      if (linked!.n > 0 && !overwrite) continue;
      await tx
        .delete(trainerHorses)
        .where(eq(trainerHorses.trainerId, trainerId));
      await tx.insert(trainerHorses).values(
        t.horseSlugs.map((slug, i) => ({
          trainerId,
          horseId: horseIds.get(slug)!,
          position: i + 1,
        })),
      );
    }

    // Written straight in, so adding the first content tells nobody (a recent win added by the admin does).
    const winWords = (w: (typeof SEED_WINS)[number]) => {
      const { slug: _slug, horseSlug, trainerSlugs: _t, ...rest } = w;
      return { ...rest, horseId: horseIds.get(horseSlug)! };
    };
    const winRows = await tx
      .insert(wins)
      .values(
        SEED_WINS.map((w) => ({
          slug: w.slug,
          // Seeded wins are not news, so phones with no account are not told about them.
          visitorsPushedAt: new Date(),
          ...winWords(w),
        })),
      )
      .onConflictDoNothing()
      .returning({ id: wins.id, slug: wins.slug });
    added.wins = winRows.length;
    const fresh = new Set(winRows.map((r) => r.slug));
    for (const w of SEED_WINS) {
      if (!overwrite && !fresh.has(w.slug)) continue;
      const [row] = overwrite
        ? await tx
            .update(wins)
            .set(winWords(w))
            .where(eq(wins.slug, w.slug))
            .returning({ id: wins.id })
        : winRows.filter((r) => r.slug === w.slug);
      if (!row) continue;
      await tx.delete(winTrainers).where(eq(winTrainers.winId, row.id));
      if (w.trainerSlugs.length > 0)
        await tx.insert(winTrainers).values(
          w.trainerSlugs.map((slug) => ({
            winId: row.id,
            trainerId: trainerIds.get(slug)!,
          })),
        );
    }

    const [facts] = await tx.select({ n: count() }).from(stableFacts);
    const factsAdded = facts!.n === 0;
    if (factsAdded) await tx.insert(stableFacts).values(SEED_STABLE_FACTS);
    else if (overwrite) await tx.update(stableFacts).set(SEED_STABLE_FACTS);

    return { ...added, stableFacts: factsAdded };
  });
}
