import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { count, eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Client } from 'pg';
import type { Database } from '../src/database/database.js';
import {
  SEED_HORSES,
  SEED_STABLE_FACTS,
  SEED_TRAINERS,
  SEED_WINS,
} from '../src/database/content-seed/content-seed.data.js';
import { seedContent } from '../src/database/content-seed/content-seed.repository.js';
import {
  contentHorses,
  notifications,
  stableFacts,
  trainerHorses,
  trainers,
  wins,
  winTrainers,
} from '../src/database/schema/index.js';

// The first public content, made from the app's own lists. The seed's own transaction commits the test's, so the file empties the public content at the end.
if (!process.env.DATABASE_URL) process.loadEnvFile('.env');
const client = new Client({ connectionString: process.env.DATABASE_URL });
const db = drizzle({ client });

describe('The first public content (e2e)', () => {
  beforeAll(() => client.connect());
  afterAll(async () => {
    await client.query('delete from content.wins');
    await client.query('delete from content.trainers');
    await client.query('delete from content.horses');
    await client.query('delete from content.stable_facts');
    await client.end();
  });
  beforeEach(async () => {
    await client.query('begin');
    // Other test files leave their own trainers and wins, which would take the places the seed needs.
    await client.query('delete from content.wins');
    await client.query('delete from content.trainers');
    await client.query('delete from content.horses');
    await client.query('delete from content.stable_facts');
  });
  afterEach(() => client.query('rollback'));

  // Found by the end of the folder's name, since its start is only the time it was made.
  const runChangeFile = async (ending: string) => {
    const folder = readdirSync('drizzle').find((d) => d.endsWith(ending))!;
    const sql = readFileSync(join('drizzle', folder, 'migration.sql'), 'utf8');
    for (const statement of sql.split('--> statement-breakpoint'))
      await client.query(statement);
  };

  const totals = async (tx: Database) => ({
    horses: (await tx.select({ n: count() }).from(contentHorses))[0]!.n,
    trainers: (await tx.select({ n: count() }).from(trainers))[0]!.n,
    wins: (await tx.select({ n: count() }).from(wins))[0]!.n,
    links: (await tx.select({ n: count() }).from(trainerHorses))[0]!.n,
    winLinks: (await tx.select({ n: count() }).from(winTrainers))[0]!.n,
    facts: (await tx.select({ n: count() }).from(stableFacts))[0]!.n,
  });

  it('adds every trainer, horse, win and the stable numbers, and tells nobody', async () => {
    const result = await seedContent(db);
    expect(result).toEqual({
      horses: SEED_HORSES.length,
      trainers: SEED_TRAINERS.length,
      wins: SEED_WINS.length,
      stableFacts: true,
    });
    const now = await totals(db);
    expect(now).toMatchObject({
      horses: SEED_HORSES.length,
      trainers: SEED_TRAINERS.length,
      wins: SEED_WINS.length,
      facts: 1,
    });
    expect(now.links).toBe(
      SEED_TRAINERS.reduce((sum, t) => sum + t.horseSlugs.length, 0),
    );
    expect(now.winLinks).toBe(
      SEED_WINS.reduce((sum, w) => sum + w.trainerSlugs.length, 0),
    );
    expect(
      (
        await db
          .select({ n: count() })
          .from(notifications)
          .where(eq(notifications.kind, 'newWin'))
      )[0]!.n,
    ).toBe(0);
  });

  it('adds nothing the second time, and keeps what the admin changed', async () => {
    await seedContent(db);
    const before = await totals(db);
    await db
      .update(wins)
      .set({ reportEn: 'Edited by the admin', reportAr: 'عدّله المدير' })
      .where(
        eq(wins.slug, 'rakaan-2yo-maiden-stakes-daaeem-incentive-race-2025'),
      );
    await db
      .update(trainers)
      .set({ fullNameAr: 'اسم جديد' })
      .where(eq(trainers.slug, 'karl-burke'));

    expect(await seedContent(db)).toEqual({
      horses: 0,
      trainers: 0,
      wins: 0,
      stableFacts: false,
    });
    expect(await totals(db)).toEqual(before);
    const [win] = await db
      .select()
      .from(wins)
      .where(
        eq(wins.slug, 'rakaan-2yo-maiden-stakes-daaeem-incentive-race-2025'),
      );
    expect(win!.reportEn).toBe('Edited by the admin');
  });

  it('sets the words back to the seed’s only when asked', async () => {
    await seedContent(db);
    await db
      .update(trainers)
      .set({ fullNameAr: 'اسم جديد' })
      .where(eq(trainers.slug, 'karl-burke'));
    await seedContent(db, { overwrite: true });
    const [burke] = await db
      .select()
      .from(trainers)
      .where(eq(trainers.slug, 'karl-burke'));
    expect(burke!.fullNameAr).toBe('كارل بيرك');
    expect(await totals(db)).toMatchObject({
      trainers: SEED_TRAINERS.length,
      wins: SEED_WINS.length,
    });
  });

  it('makes the one stable numbers row from the app’s figures, and a second run keeps the admin’s edit', async () => {
    await seedContent(db);
    const [row] = await db.select().from(stableFacts);
    expect(row).toMatchObject({ ...SEED_STABLE_FACTS, version: 1 });
    await db.update(stableFacts).set({ stables: 15 });
    expect(await seedContent(db)).toMatchObject({ stableFacts: false });
    const rows = await db.select().from(stableFacts);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ stables: 15, version: 2 });
    await seedContent(db, { overwrite: true });
    expect((await db.select().from(stableFacts))[0]!.stables).toBe(14);
  });

  it('the migration turns the first short slugs into the full ones once, and a second run changes nothing', async () => {
    await seedContent(db);
    await client.query(
      `update content.trainers set slug = 'burke' where slug = 'karl-burke'`,
    );
    await client.query(
      `update content.wins set slug = 'shadow' where slug = 'al-leith-shadow-arn-2026'`,
    );
    for (let run = 0; run < 2; run += 1)
      await runChangeFile('_content_slugs_match_the_app');
    const slugs = async (table: string) =>
      (await client.query(`select slug from content.${table}`)).rows.map(
        (r) => r.slug as string,
      );
    expect(await slugs('trainers')).toContain('karl-burke');
    expect(await slugs('trainers')).not.toContain('burke');
    expect(await slugs('wins')).toContain('al-leith-shadow-arn-2026');
    expect(await slugs('wins')).not.toContain('shadow');
  });

  it('the migration corrects the old Arabic once, and keeps what the admin wrote', async () => {
    await seedContent(db);
    // A filled database holds the first seed's words, beside what the admin wrote since.
    await client.query(
      `update content.trainers set full_name_ar = 'أحمد المهيربي' where slug = 'ahmed-al-mehairbi'`,
    );
    // Until 24 December the two co-trainers had shorter bios, in both languages.
    for (const bio of [
      [
        'antonio-cintra',
        'Co-trains with Julio Olascoaga.',
        'يشارك خوليو أولاسكواغا في التدريب.',
      ],
      [
        'julio-olascoaga',
        'Co-trains with Antonio Cintra.',
        'يشارك أنطونيو سينترا في التدريب.',
      ],
    ])
      await client.query(
        'update content.trainers set bio_en = $2, bio_ar = $3 where slug = $1',
        bio,
      );
    await client.query(
      `update content.wins set going_ar = 'عادي' where slug = 'ezz-al-leith-ebf-novice-stakes-2026'`,
    );
    await client.query(
      `update content.wins set jockey_ar = 'اسم كتبه المدير' where slug = 'buraak-uae-president-cup-2026'`,
    );
    const words = async () =>
      (
        await client.query(
          `select (select full_name_ar from content.trainers where slug = 'ahmed-al-mehairbi') as name,
             (select bio_ar from content.trainers where slug = 'antonio-cintra') as cintra,
             (select bio_ar from content.trainers where slug = 'julio-olascoaga') as olascoaga,
             (select going_ar from content.wins where slug = 'ezz-al-leith-ebf-novice-stakes-2026') as going,
             (select jockey_ar from content.wins where slug = 'buraak-uae-president-cup-2026') as jockey,
             (select sum(version)::int from content.trainers) as "trainerVersions",
             (select sum(version)::int from content.wins) as versions`,
        )
      ).rows[0] as Record<string, unknown>;

    await runChangeFile('_arabic_corrections');
    const once = await words();
    expect(once).toMatchObject({
      name: 'أحمد المحيربي',
      cintra: 'يدرّب بالشراكة مع خوليو أولاسكواغا.',
      olascoaga: 'يدرّب بالشراكة مع أنطونيو سينترا.',
      going: 'عادية',
      jockey: 'اسم كتبه المدير',
    });
    await runChangeFile('_arabic_corrections');
    expect(await words()).toEqual(once);
  });

  it('puts the three wins with a second photo description in place, and the going where the record had more than the surface', async () => {
    await seedContent(db);
    const rows = await db.select().from(wins);
    expect(
      rows
        .filter((w) => w.newsPhotoAltEn)
        .map((w) => w.slug)
        .sort(),
    ).toEqual([
      'karama-al-leith-prix-du-clos-guiot-2026',
      'majd-al-leith-azizi-riviera-2026',
      'spareo-prix-mushrae-2026',
    ]);
    expect(
      rows.find(
        (w) =>
          w.slug === 'al-laith-uae-breeders-cup-for-arabian-purebreds-2026',
      )?.fieldSize,
    ).toBe(16);
    expect(
      rows.find((w) => w.slug === 'buraak-uae-president-cup-2026'),
    ).toMatchObject({
      surface: 'dirt',
      goingEn: 'Sand',
      goingAr: 'رمل',
      grade: 'G3',
    });
  });
});
