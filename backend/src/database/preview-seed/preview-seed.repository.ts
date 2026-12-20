import { and, eq, inArray, isNull, sql } from 'drizzle-orm';
import { horseSlug } from '../../horses/horses.schemas.js';
import { COMMUNITY_RULES_VERSION } from '../../profiles/community-rules.js';
import { seedDevTestUpdates } from '../../updates/dev-test-updates.repository.js';
import type { Database, Transaction } from '../database.js';
import {
  horses,
  horseTrainers,
  horseWins,
  profiles,
  raceEntries,
} from '../schema/index.js';
import {
  SAMPLE_EMAIL_DOMAIN,
  SAMPLE_HORSES,
  SAMPLE_MEMBERS,
  SAMPLE_TRAINER_WITH_UPDATES,
  sampleCognitoId,
  sampleEmail,
} from './preview-seed.data.js';

// Any number: it only has to be the same for every run of this command.
const PREVIEW_SEED_LOCK = 4_101_004;
const DAY = 24 * 60 * 60 * 1000;

export type PreviewSeedResult = {
  members: number;
  horses: number;
  races: number;
  racesMoved: number;
  wins: number;
  updates: number;
  likes: number;
  comments: number;
  views: number;
};

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

// Adds what is missing and leaves the rest alone, so a second run changes nothing except moving sample races that are already in the past to the future. Never creates a sign-in account: Cognito is the owner's.
export async function seedPreview(
  db: Database | Transaction,
  today: Date = new Date(),
): Promise<PreviewSeedResult> {
  return db.transaction(async (tx) => {
    // Two runs at the same moment wait for each other, so both cannot see the same row as missing.
    await tx.execute(sql`select pg_advisory_xact_lock(${PREVIEW_SEED_LOCK})`);
    const members = await addMembers(tx);
    const stable = await addHorses(tx, members.ids);
    const races = await addRaces(tx, stable.horseIds, members.ids, today);
    const wins = await addWins(tx, stable.horseIds, members.ids);
    // The existing development command adds the videos, likes, comments and views; only sample owners react.
    const updates = await seedDevTestUpdates(
      tx,
      SAMPLE_TRAINER_WITH_UPDATES,
      `%@${SAMPLE_EMAIL_DOMAIN}`,
    );
    if (!updates.done)
      throw new Error(`The sample updates were not added (${updates.reason}).`);
    return {
      members: members.added,
      horses: stable.added,
      races: races.added,
      racesMoved: races.moved,
      wins,
      updates: updates.updates,
      likes: updates.likes,
      comments: updates.comments,
      views: updates.views,
    };
  });
}

async function addMembers(tx: Transaction) {
  const added = await tx
    .insert(profiles)
    .values(
      SAMPLE_MEMBERS.map((member) => ({
        cognitoId: sampleCognitoId(member.key),
        email: sampleEmail(member.key),
        fullName: member.fullName,
        role: member.role,
        status: 'active' as const,
        rulesAcceptedAt: new Date(),
        rulesVersion: COMMUNITY_RULES_VERSION,
      })),
    )
    .onConflictDoNothing()
    .returning({ id: profiles.id });
  const rows = await tx
    .select({ id: profiles.id, cognitoId: profiles.cognitoId })
    .from(profiles)
    .where(
      inArray(
        profiles.cognitoId,
        SAMPLE_MEMBERS.map(({ key }) => sampleCognitoId(key)),
      ),
    );
  const byKey = new Map(
    SAMPLE_MEMBERS.map(({ key }) => [
      key,
      rows.find((row) => row.cognitoId === sampleCognitoId(key))!.id,
    ]),
  );
  return { added: added.length, ids: byKey };
}

async function addHorses(tx: Transaction, members: Map<string, string>) {
  let added = 0;
  const horseIds = new Map<string, string>();
  for (const sample of SAMPLE_HORSES) {
    const trainerId = members.get(sample.trainer)!;
    const slug = horseSlug(sample.name);
    let [horse] = await tx
      .select({ id: horses.id })
      .from(horses)
      .where(and(eq(horses.slug, slug), isNull(horses.deletedAt)));
    if (!horse) {
      [horse] = await tx
        .insert(horses)
        .values({
          name: sample.name,
          slug,
          sex: sample.sex,
          breed: 'Thoroughbred',
          bredIn: 'GB',
          colour: sample.colour,
          sire: 'Sample Sire',
          dam: 'Sample Dam',
          foaledYear: sample.foaledYear,
          addedBy: trainerId,
        })
        .returning({ id: horses.id });
      added += 1;
    }
    await tx
      .insert(horseTrainers)
      .values({ horseId: horse!.id, trainerId })
      .onConflictDoNothing();
    horseIds.set(sample.name, horse!.id);
  }
  return { added, horseIds };
}

async function addRaces(
  tx: Transaction,
  horseIds: Map<string, string>,
  members: Map<string, string>,
  today: Date,
) {
  let added = 0;
  let moved = 0;
  for (const sample of SAMPLE_HORSES) {
    const horseId = horseIds.get(sample.name)!;
    const trainerId = members.get(sample.trainer)!;
    for (const race of sample.races) {
      const raceDate = isoDay(new Date(today.getTime() + race.inDays * DAY));
      const [existing] = await tx
        .select({ id: raceEntries.id, raceDate: raceEntries.raceDate })
        .from(raceEntries)
        .where(
          and(
            eq(raceEntries.horseId, horseId),
            eq(raceEntries.raceName, race.name),
            isNull(raceEntries.deletedAt),
          ),
        );
      if (!existing) {
        await tx.insert(raceEntries).values({
          horseId,
          trainerId,
          raceName: race.name,
          racecourse: 'Sample Racecourse',
          raceDate,
          startTime: '18:30',
          metres: race.metres,
          raceClass: race.raceClass,
          addedBy: trainerId,
        });
        added += 1;
      } else if (existing.raceDate < isoDay(today)) {
        // The calendar moves on, so a rerun before a test round gives testers races still to come.
        await tx
          .update(raceEntries)
          .set({ raceDate })
          .where(eq(raceEntries.id, existing.id));
        moved += 1;
      }
    }
  }
  return { added, moved };
}

async function addWins(
  tx: Transaction,
  horseIds: Map<string, string>,
  members: Map<string, string>,
) {
  let added = 0;
  for (const sample of SAMPLE_HORSES) {
    const horseId = horseIds.get(sample.name)!;
    const [existing] = await tx
      .select({ id: horseWins.id })
      .from(horseWins)
      .where(
        and(
          eq(horseWins.horseId, horseId),
          eq(horseWins.raceName, sample.win.raceName),
          isNull(horseWins.deletedAt),
        ),
      );
    if (existing) continue;
    await tx.insert(horseWins).values({
      horseId,
      addedBy: members.get(sample.trainer)!,
      raceName: sample.win.raceName,
      racecourse: 'Sample Racecourse',
      country: 'AE',
      raceDate: sample.win.date,
      level: 'handicap',
      jockey: 'Sample Jockey',
      metres: 1600,
      winningTime: sample.win.winningTime,
      odds: sample.win.odds,
      fieldSize: 12,
      surface: 'turf',
    });
    added += 1;
  }
  return added;
}
