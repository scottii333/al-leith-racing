import { count, eq, like, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Client } from 'pg';
import type { Transaction } from '../src/database/database.js';
import { seedContent } from '../src/database/content-seed/content-seed.repository.js';
import { runPreviewSeed } from '../src/database/preview-seed/preview-seed.run.js';
import {
  SAMPLE_EMAIL_DOMAIN,
  SAMPLE_HORSES,
  SAMPLE_MEMBERS,
} from '../src/database/preview-seed/preview-seed.data.js';
import { seedPreview } from '../src/database/preview-seed/preview-seed.repository.js';
import {
  horses,
  horseWins,
  profiles,
  raceEntries,
  updateComments,
  updateLikes,
  updates,
  updateViews,
} from '../src/database/schema/index.js';
import { createFirstAdmin } from '../src/profiles/first-admin.repository.js';

// Run with TEST_DATABASE=alr_e2e_pvseed npm run test:e2e to keep it apart from another run. Most tests are rolled back; the two that run the command itself commit and clean up after.
if (!process.env.DATABASE_URL) process.loadEnvFile('.env');
const client = new Client({ connectionString: process.env.DATABASE_URL });
const db = drizzle({ client });

const SAMPLE_EMAILS = `%@${SAMPLE_EMAIL_DOMAIN}`;

async function undone(check: (tx: Transaction) => Promise<void>) {
  const undo = new Error('undo');
  await db
    .transaction(async (tx) => {
      await check(tx);
      throw undo;
    })
    .catch((error: unknown) => {
      if (error !== undo) throw error;
    });
}

const sampleProfiles = (tx: Transaction) =>
  tx.select().from(profiles).where(like(profiles.email, SAMPLE_EMAILS));

// Every table the seed writes, counted, to prove a refused or repeated run changes nothing.
async function everything(tx: Transaction) {
  return {
    profiles: (await tx.select({ n: count() }).from(profiles))[0]!.n,
    horses: (await tx.select({ n: count() }).from(horses))[0]!.n,
    races: (await tx.select({ n: count() }).from(raceEntries))[0]!.n,
    wins: (await tx.select({ n: count() }).from(horseWins))[0]!.n,
    updates: (await tx.select({ n: count() }).from(updates))[0]!.n,
    likes: (await tx.select({ n: count() }).from(updateLikes))[0]!.n,
    comments: (await tx.select({ n: count() }).from(updateComments))[0]!.n,
    views: (await tx.select({ n: count() }).from(updateViews))[0]!.n,
  };
}

// The order matters: each line removes what the next one points at.
async function removeSampleData() {
  const sample = `(select id from app.profiles where email like '${SAMPLE_EMAILS}')`;
  for (const statement of [
    `delete from app.updates where posted_by in ${sample}`,
    `delete from app.race_entries where added_by in ${sample}`,
    `delete from app.horse_wins where added_by in ${sample}`,
    `delete from app.horse_trainers where trainer_id in ${sample}`,
    `delete from app.horses where added_by in ${sample}`,
    `delete from app.profiles where email like '${SAMPLE_EMAILS}'`,
  ])
    await client.query(statement);
}

describe('The preview sample data (e2e)', () => {
  const quiet = () => vi.spyOn(console, 'error').mockImplementation(() => {});

  beforeAll(() => client.connect());
  afterAll(async () => {
    await removeSampleData();
    await client.end();
  });
  afterEach(() => vi.restoreAllMocks());

  it('adds members of each role, horses, races, wins and updates with reactions, all on the test domain', async () => {
    await undone(async (tx) => {
      const before = await everything(tx);
      const result = await seedPreview(tx);

      expect(result).toMatchObject({
        members: SAMPLE_MEMBERS.length,
        horses: SAMPLE_HORSES.length,
        races: SAMPLE_HORSES.flatMap((horse) => horse.races).length,
        racesMoved: 0,
        wins: SAMPLE_HORSES.length,
        updates: 6,
      });
      expect(result.likes).toBeGreaterThan(0);
      expect(result.comments).toBeGreaterThan(0);
      expect(result.views).toBeGreaterThan(0);

      const members = await sampleProfiles(tx);
      expect(new Set(members.map((member) => member.role))).toEqual(
        new Set(['trainer', 'owner']),
      );
      for (const member of members) {
        expect(member.status).toBe('active');
        expect(member.email.endsWith(`@${SAMPLE_EMAIL_DOMAIN}`)).toBe(true);
        expect(member.fullName.startsWith('Sample ')).toBe(true);
        // A real Cognito account id is a UUID, so nobody can sign in as a sample member.
        expect(member.cognitoId.startsWith('sample-preview-')).toBe(true);
      }

      const after = await everything(tx);
      expect(after.profiles - before.profiles).toBe(SAMPLE_MEMBERS.length);
      expect(after.horses - before.horses).toBe(SAMPLE_HORSES.length);
    });
  });

  it('adds only sample accounts: every reaction and every row belongs to a sample member', async () => {
    await undone(async (tx) => {
      // A real owner already in the database must not be given likes, comments or views.
      const [real] = await tx
        .insert(profiles)
        .values({
          cognitoId: 'a-real-owner',
          email: 'real.owner@example.com',
          fullName: 'Real Owner',
          role: 'owner',
          status: 'active',
        })
        .returning({ id: profiles.id });
      await seedPreview(tx);
      const reactions = [
        await tx
          .select()
          .from(updateLikes)
          .where(eq(updateLikes.profileId, real!.id)),
        await tx
          .select()
          .from(updateViews)
          .where(eq(updateViews.profileId, real!.id)),
        await tx
          .select()
          .from(updateComments)
          .where(eq(updateComments.profileId, real!.id)),
      ];
      expect(reactions.flat()).toEqual([]);
    });
  });

  it('adds nothing the second time', async () => {
    await undone(async (tx) => {
      await seedPreview(tx);
      const first = await everything(tx);
      const again = await seedPreview(tx);
      expect(again).toEqual({
        members: 0,
        horses: 0,
        races: 0,
        racesMoved: 0,
        wins: 0,
        updates: 0,
        likes: 0,
        comments: 0,
        views: 0,
      });
      expect(await everything(tx)).toEqual(first);
    });
  });

  it('moves a sample race that is already past to the future, and leaves future ones alone', async () => {
    await undone(async (tx) => {
      await seedPreview(tx, new Date('2026-01-01T09:00:00Z'));
      const rerun = await seedPreview(tx, new Date('2026-06-01T09:00:00Z'));
      expect(rerun.races).toBe(0);
      expect(rerun.racesMoved).toBe(
        SAMPLE_HORSES.flatMap((horse) => horse.races).length,
      );
      const dates = (
        await tx.select({ date: raceEntries.raceDate }).from(raceEntries)
      )
        .map((row) => row.date)
        .filter((date) => date >= '2026-06-01');
      expect(dates.length).toBeGreaterThanOrEqual(rerun.racesMoved);
      const third = await seedPreview(tx, new Date('2026-06-02T09:00:00Z'));
      expect(third.racesMoved).toBe(0);
    });
  });

  it('keeps the first real admin possible: it creates no system admin', async () => {
    await undone(async (tx) => {
      await tx
        .update(profiles)
        .set({ status: 'removed' })
        .where(eq(profiles.role, 'system_admin'));
      await seedPreview(tx);
      const result = await createFirstAdmin(tx, {
        email: 'first.admin@example.com',
        fullName: 'First Admin',
        cognitoId: 'a-real-cognito-sub',
      });
      expect(result.done).toBe(true);
    });
  });

  describe('the command itself', () => {
    const local = process.env.DATABASE_URL!;
    const env = (settings: Record<string, string>) => ({
      DATABASE_URL: local,
      ...settings,
    });
    const countRows = async () => {
      const [row] = (
        await client.query<{ n: string }>(
          `select count(*) as n from app.profiles where email like '${SAMPLE_EMAILS}'`,
        )
      ).rows;
      return Number(row!.n);
    };

    it.each([
      ['production', { NODE_ENV: 'production', APP_ENV: 'production' }],
      [
        'production with the wrong NODE_ENV',
        { NODE_ENV: 'development', APP_ENV: 'production' },
      ],
      ['an APP_ENV that is not set', { NODE_ENV: 'production' }],
      ['development', { NODE_ENV: 'development', APP_ENV: 'development' }],
      ['a capital letter', { NODE_ENV: 'production', APP_ENV: 'Preview' }],
    ])('refuses %s and writes nothing', async (_, settings) => {
      const error = quiet();
      await removeSampleData();
      expect(await runPreviewSeed(env(settings))).toBe(1);
      expect(error).toHaveBeenCalledOnce();
      expect(await countRows()).toBe(0);
    });

    it('runs for preview, says what it added, and a second run adds nothing', async () => {
      const log = vi.spyOn(console, 'log').mockImplementation(() => {});
      await removeSampleData();
      const settings = env({ NODE_ENV: 'production', APP_ENV: 'preview' });

      expect(await runPreviewSeed(settings)).toBe(0);
      expect(await countRows()).toBe(SAMPLE_MEMBERS.length);
      expect(log.mock.calls[0]![0]).toContain('4 members, 4 horses');

      log.mockClear();
      expect(await runPreviewSeed(settings)).toBe(0);
      expect(log.mock.calls.at(-1)![0]).toContain('Nothing new');
      expect(await countRows()).toBe(SAMPLE_MEMBERS.length);
    });

    it('stops with a plain message, not a crash, when the database settings are wrong', async () => {
      const error = quiet();
      const answer = await runPreviewSeed({
        APP_ENV: 'preview',
        DATABASE_URL: 'postgres://u:p@db.example.com:5432/alr',
      });
      expect(answer).toBe(1);
      expect(String(error.mock.calls[0]![0])).toContain('Not run');
      expect(String(error.mock.calls[0]![0])).not.toContain('u:p@');
    });
  });

  describe('the other one-off commands are for every place and carry no sample data', () => {
    it('the public content seed writes no member, so it is safe in production', async () => {
      await undone(async (tx) => {
        // Other test files leave their own public trainers and wins, which would take the places the seed needs.
        for (const table of ['wins', 'trainers', 'horses', 'stable_facts'])
          await tx.execute(sql.raw(`delete from content.${table}`));
        const before = await everything(tx);
        await seedContent(tx);
        expect(await everything(tx)).toEqual(before);
      });
    });
  });
});
