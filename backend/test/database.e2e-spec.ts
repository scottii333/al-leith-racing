import { randomUUID } from 'node:crypto';
import { eq, inArray, max } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Client } from 'pg';
import {
  auditLog,
  contentHorses,
  DAILY_UPLOAD_BYTES,
  DAILY_UPLOAD_FILES,
  dailyUploads,
  devices,
  horses,
  horseTrainers,
  horseWins,
  notifications,
  profiles,
  raceDayRaces,
  raceDays,
  raceEntries,
  reports,
  stableFacts,
  trainerHorses,
  trainers,
  updateComments,
  updateLikes,
  updates,
  updateMedia,
  updateViews,
  wins,
} from '../src/database/schema/index.js';
import { HORSE_BREEDS, horseSlug } from '../src/horses/horses.schemas.js';

// Checks that the database itself refuses bad data, even if a bug gets past our API.
// Each test runs inside a transaction that is rolled back, so the practice data stays clean.
if (!process.env.DATABASE_URL) process.loadEnvFile('.env');
const client = new Client({ connectionString: process.env.DATABASE_URL });
const db = drizzle({ client });

const CHECK = '23514';
const UNIQUE = '23505';
const FOREIGN_KEY = '23503';
const REFUSED = '42501';

function pgCode(error: unknown): string | undefined {
  for (
    let e = error as { code?: string; cause?: unknown } | undefined;
    e;
    e = e.cause as typeof e
  ) {
    if (typeof e.code === 'string' && /^[0-9A-Z]{5}$/.test(e.code))
      return e.code;
  }
  return undefined;
}

// A savepoint lets one test expect several refusals without ending its transaction.
async function refusal(
  run: () => PromiseLike<unknown>,
): Promise<string | undefined> {
  await client.query('savepoint attempt');
  try {
    await run();
  } catch (error) {
    await client.query('rollback to savepoint attempt');
    return pgCode(error);
  }
  await client.query('release savepoint attempt');
  return undefined;
}

async function seed() {
  // The public Team page, kept apart from the accounts below (decision 0063).
  // A place is used once in a country, so it goes after the trainers other test files left behind.
  const [last] = await db.select({ n: max(trainers.position) }).from(trainers);
  const [team] = await db
    .insert(trainers)
    .values({
      slug: 'test-trainer-one',
      fullName: 'Test Trainer One',
      fullNameAr: 'مدرب تجريبي',
      country: 'uae',
      position: (last?.n ?? 0) + 1,
    })
    .returning();
  const [publicHorse] = await db
    .insert(contentHorses)
    .values({ slug: 'test-public-horse', name: 'Test Public Horse' })
    .returning();
  const [trainer, owner, otherTrainer] = await db
    .insert(profiles)
    .values([
      {
        cognitoId: 'test-cognito-1',
        email: 'trainer@example.com',
        fullName: 'Test Trainer One',
        role: 'trainer',
      },
      {
        cognitoId: 'test-cognito-2',
        email: 'owner@example.com',
        fullName: 'Test Owner',
        role: 'owner',
      },
      {
        cognitoId: 'test-cognito-4',
        email: 'other.trainer@example.com',
        fullName: 'Test Trainer Two',
        role: 'trainer',
      },
    ])
    .returning();
  const [horse] = await db
    .insert(horses)
    .values({
      slug: 'test-horse',
      name: 'Test Horse',
      addedBy: trainer!.id,
    })
    .returning();
  await db
    .insert(horseTrainers)
    .values({ horseId: horse!.id, trainerId: trainer!.id });
  const [update] = await db
    .insert(updates)
    .values({
      trainerId: trainer!.id,
      horseId: horse!.id,
      postedBy: trainer!.id,
    })
    .returning();
  return {
    team: team!,
    trainer: trainer!,
    otherTrainer: otherTrainer!,
    owner: owner!,
    horse: horse!,
    publicHorse: publicHorse!,
    update: update!,
  };
}

describe('Database rules (e2e)', () => {
  let s: Awaited<ReturnType<typeof seed>>;

  beforeAll(() => client.connect());
  afterAll(() => client.end());
  beforeEach(async () => {
    await client.query('begin');
    s = await seed();
  });
  afterEach(() => client.query('rollback'));

  it('makes time-ordered UUIDv7 ids by itself', () => {
    expect(s.horse.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-/);
  });

  it('keeps one account per email, in small letters only (profiles)', async () => {
    const account = {
      cognitoId: 'test-cognito-3',
      fullName: 'Test Person',
      role: 'owner' as const,
    };
    expect(
      await refusal(() =>
        db.insert(profiles).values({ ...account, email: 'Owner@Example.com' }),
      ),
    ).toBe(CHECK);
    expect(
      await refusal(() =>
        db.insert(profiles).values({ ...account, email: 'owner@example.com' }),
      ),
    ).toBe(UNIQUE);
    expect(
      await refusal(() =>
        db.insert(profiles).values({ ...account, email: 'not-an-email' }),
      ),
    ).toBe(CHECK);
  });

  it('saves an agreement to the community rules with both its time and a real version (decision 0076)', async () => {
    const agree = (fields: Partial<typeof profiles.$inferInsert>) =>
      db.update(profiles).set(fields).where(eq(profiles.id, s.owner.id));
    expect(await refusal(() => agree({ rulesVersion: 1 }))).toBe(CHECK);
    expect(await refusal(() => agree({ rulesAcceptedAt: new Date() }))).toBe(
      CHECK,
    );
    expect(
      await refusal(() =>
        agree({ rulesAcceptedAt: new Date(), rulesVersion: 0 }),
      ),
    ).toBe(CHECK);
    expect(
      await refusal(() =>
        agree({ rulesAcceptedAt: new Date(), rulesVersion: 1 }),
      ),
    ).toBeUndefined();
  });

  it("links a horse to a trainer's own account, never to the public team (R2, decision 0063)", async () => {
    const link = (trainerId: string) =>
      db.insert(horseTrainers).values({ horseId: s.horse.id, trainerId });
    expect(await refusal(() => link(s.team.id))).toBe(FOREIGN_KEY);
    expect(
      await refusal(() => link('00000000-0000-4000-8000-000000000000')),
    ).toBe(FOREIGN_KEY);
    expect(await refusal(() => link(s.otherTrainer.id))).toBeUndefined();
    expect(await refusal(() => link(s.trainer.id))).toBe(UNIQUE);
  });

  it('accepts horse names of letters only, at most 30, once in the stable (R9)', async () => {
    const horse = (name: string, slug: string) =>
      db.insert(horses).values({ slug, name, addedBy: s.trainer.id });
    expect(
      await refusal(() => horse("Étoile D'Or", 'etoile-d-or')),
    ).toBeUndefined();
    expect(await refusal(() => horse('Horse 123', 'horse-123'))).toBe(CHECK);
    expect(await refusal(() => horse('A'.repeat(31), 'long-name'))).toBe(CHECK);
    expect(await refusal(() => horse('TEST HORSE', 'test-horse-again'))).toBe(
      UNIQUE,
    );
  });

  it('keeps a horse breed to the fixed list, and colour, sire and dam trimmed within their limits (decision 0087)', async () => {
    const set = (values: Partial<typeof horses.$inferInsert>) =>
      db.update(horses).set(values).where(eq(horses.id, s.horse.id));
    for (const breed of HORSE_BREEDS) {
      expect(await refusal(() => set({ breed }))).toBeUndefined();
    }
    expect(await refusal(() => set({ breed: 'Pony' }))).toBe(CHECK);
    expect(await refusal(() => set({ breed: 'arabian' }))).toBe(CHECK);
    expect(await refusal(() => set({ breed: '' }))).toBe(CHECK);

    for (const [column, max] of [
      ['colour', 40],
      ['sire', 80],
      ['dam', 80],
    ] as const) {
      expect(await refusal(() => set({ [column]: 'x'.repeat(max) }))).toBe(
        undefined,
      );
      expect(await refusal(() => set({ [column]: 'x'.repeat(max + 1) }))).toBe(
        CHECK,
      );
      expect(await refusal(() => set({ [column]: '' }))).toBe(CHECK);
      expect(await refusal(() => set({ [column]: '   ' }))).toBe(CHECK);
      expect(await refusal(() => set({ [column]: ' Bay' }))).toBe(CHECK);
      expect(await refusal(() => set({ [column]: null }))).toBeUndefined();
    }
  });

  it('keeps a photo inside its own horse or member folder and to a photo file ending (decision 0089)', async () => {
    const file = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
    const setHorse = (photoKey: string | null) =>
      db.update(horses).set({ photoKey }).where(eq(horses.id, s.horse.id));
    const setMember = (photoKey: string | null) =>
      db
        .update(profiles)
        .set({ photoKey })
        .where(eq(profiles.id, s.trainer.id));
    for (const ext of ['jpg', 'png', 'heic']) {
      expect(
        await refusal(() => setHorse(`horses/${s.horse.id}/${file}.${ext}`)),
      ).toBeUndefined();
      expect(
        await refusal(() =>
          setMember(`profiles/${s.trainer.id}/${file}.${ext}`),
        ),
      ).toBeUndefined();
    }
    for (const key of [
      `horses/${s.trainer.id}/${file}.jpg`,
      `profiles/${s.horse.id}/${file}.jpg`,
      `updates/${s.trainer.id}/${file}.jpg`,
      `horses/${s.horse.id}/${file}.mp4`,
      `horses/${s.horse.id}/${file}.jpgx`,
      `horses/${s.horse.id}/${'a'.repeat(200)}.jpg`,
      `${s.horse.id}/${file}.jpg`,
      '',
    ]) {
      expect(await refusal(() => setHorse(key))).toBe(CHECK);
    }
    // A member's folder is their own: a key of another member's folder, or of a horse, is refused.
    expect(
      await refusal(() =>
        setMember(`profiles/${s.otherTrainer.id}/${file}.jpg`),
      ),
    ).toBe(CHECK);
    expect(
      await refusal(() => setMember(`horses/${s.horse.id}/${file}.jpg`)),
    ).toBe(CHECK);
    expect(await refusal(() => setHorse(null))).toBeUndefined();
    expect(await refusal(() => setMember(null))).toBeUndefined();
  });

  it('counts only horses that are not removed for a name and a link, so a removed horse can be added again (decision 0077)', async () => {
    const horse = (name: string, slug: string) =>
      db
        .insert(horses)
        .values({ slug, name, addedBy: s.trainer.id })
        .returning();
    const setRemoved = (id: string, deletedAt: Date | null) =>
      db.update(horses).set({ deletedAt }).where(eq(horses.id, id));

    await setRemoved(s.horse.id, new Date());
    const [again] = await horse('Test Horse', 'test-horse');
    // The new horse holds the name and the link, whatever the capitals.
    expect(await refusal(() => horse('TEST HORSE', 'other-link'))).toBe(UNIQUE);
    expect(await refusal(() => horse('Other Name', 'test-horse'))).toBe(UNIQUE);
    // Bringing the old one back would make a second horse with that name and link.
    expect(await refusal(() => setRemoved(s.horse.id, null))).toBe(UNIQUE);

    // Removed horses do not count, so any number of them can share a name.
    await setRemoved(again!.id, new Date());
    expect(
      await refusal(() => horse('Test Horse', 'test-horse')),
    ).toBeUndefined();
  });

  it('keeps the mark of a review account as the invite made it, never on a system admin (R38, decision 0125)', async () => {
    const mark = (isReview: boolean) => ({
      cognitoId: 'test-cognito-review',
      email: 'review@example.com',
      fullName: 'Test Reviewer',
      isReview,
    });
    expect(
      await refusal(() =>
        db.insert(profiles).values({ ...mark(true), role: 'system_admin' }),
      ),
    ).toBe(CHECK);
    const [reviewer] = await db
      .insert(profiles)
      .values({ ...mark(true), role: 'trainer' })
      .returning();
    for (const { id, isReview } of [reviewer!, s.trainer])
      expect(
        await refusal(() =>
          db
            .update(profiles)
            .set({ isReview: !isReview })
            .where(eq(profiles.id, id)),
        ),
      ).toBe(CHECK);

    const horse = (addedBy: string, isReview: boolean, name = 'Test Horse') =>
      db
        .insert(horses)
        .values({ slug: `${horseSlug(name)}-r1`, name, addedBy, isReview })
        .returning();
    // A horse carries its trainer's mark, so each group has a name once.
    for (const [trainer, isReview] of [
      [s.trainer.id, true],
      [reviewer!.id, false],
    ] as const)
      expect(await refusal(() => horse(trainer, isReview, 'Wrong Mark'))).toBe(
        FOREIGN_KEY,
      );
    await horse(reviewer!.id, true);
    expect(await refusal(() => horse(reviewer!.id, true, 'TEST HORSE'))).toBe(
      UNIQUE,
    );
  });

  it('lets a trainer enter only a horse they train, with checked limits (R7)', async () => {
    const entry = {
      horseId: s.horse.id,
      raceName: 'Test Stakes',
      racecourse: 'Test Racecourse',
      raceDate: '2027-01-15',
      addedBy: s.trainer.id,
    };
    expect(
      await refusal(() =>
        db.insert(raceEntries).values({ ...entry, trainerId: s.trainer.id }),
      ),
    ).toBeUndefined();
    // Another day, so the same-race rule below does not answer first.
    expect(
      await refusal(() =>
        db.insert(raceEntries).values({
          ...entry,
          trainerId: s.otherTrainer.id,
          raceDate: '2027-01-16',
        }),
      ),
    ).toBe(FOREIGN_KEY);
    expect(
      await refusal(() =>
        db
          .insert(raceEntries)
          .values({ ...entry, trainerId: s.trainer.id, metres: 799 }),
      ),
    ).toBe(CHECK);
    expect(
      await refusal(() =>
        db.insert(raceEntries).values({
          ...entry,
          trainerId: s.trainer.id,
          raceName: 'x'.repeat(121),
        }),
      ),
    ).toBe(CHECK);
  });

  it('keeps a horse in the same race on the same day once, whatever the capitals, removed races aside (R7)', async () => {
    const entry = {
      horseId: s.horse.id,
      trainerId: s.trainer.id,
      raceName: 'Test Stakes',
      racecourse: 'Test Racecourse',
      raceDate: '2027-01-15',
      addedBy: s.trainer.id,
    };
    const add = (change: Partial<typeof raceEntries.$inferInsert> = {}) =>
      db
        .insert(raceEntries)
        .values({ ...entry, ...change })
        .returning();
    const [first] = await add();
    expect(await refusal(() => add())).toBe(UNIQUE);
    expect(await refusal(() => add({ raceName: 'TEST STAKES' }))).toBe(UNIQUE);
    expect(
      await refusal(() => add({ raceDate: '2027-01-16' })),
    ).toBeUndefined();

    await db
      .update(raceEntries)
      .set({ deletedAt: new Date() })
      .where(eq(raceEntries.id, first!.id));
    expect(await refusal(() => add())).toBeUndefined();
  });

  it('lets a trainer post only about a horse they train (R4)', async () => {
    expect(
      await refusal(() =>
        db.insert(updates).values({
          trainerId: s.otherTrainer.id,
          horseId: s.horse.id,
          postedBy: s.trainer.id,
        }),
      ),
    ).toBe(FOREIGN_KEY);
  });

  it('lets an update be about no horse, but never about a horse of another trainer (R4)', async () => {
    const none = await db
      .insert(updates)
      .values({ trainerId: s.trainer.id, postedBy: s.trainer.id })
      .returning();
    expect(none[0]!.horseId).toBeNull();
  });

  it("keeps an update's words and feeling inside their limits (decision 0085)", async () => {
    const base = { trainerId: s.trainer.id, postedBy: s.trainer.id };
    const post = (change: Partial<typeof updates.$inferInsert>) =>
      refusal(() => db.insert(updates).values({ ...base, ...change }));
    expect(await post({ description: 'Morning gallop' })).toBeUndefined();
    expect(await post({ feeling: 'proud' })).toBeUndefined();
    expect(await post({ description: '' })).toBe(CHECK);
    expect(await post({ description: ' padded ' })).toBe(CHECK);
    expect(await post({ description: 'x'.repeat(2201) })).toBe(CHECK);
    expect(await post({ description: 'x'.repeat(2200) })).toBeUndefined();
    expect(await post({ feeling: 'angry' })).toBe(CHECK);
  });

  it('lets an update be marked edited only at or after the time it was posted (decision 0085)', async () => {
    const [row] = await db
      .insert(updates)
      .values({ trainerId: s.trainer.id, postedBy: s.trainer.id })
      .returning();
    const edit = (editedAt: Date) =>
      refusal(() =>
        db.update(updates).set({ editedAt }).where(eq(updates.id, row!.id)),
      );
    expect(row!.editedAt).toBeNull();
    expect(await edit(new Date(row!.createdAt.getTime() - 1000))).toBe(CHECK);
    expect(
      await edit(new Date(row!.createdAt.getTime() + 1000)),
    ).toBeUndefined();
  });

  it('holds at most five photos or videos, a photo with no length or still (decision 0085)', async () => {
    const put = (position: number, change = {}) =>
      refusal(() =>
        db.insert(updateMedia).values({
          updateId: s.update.id,
          position,
          mediaKey: `test/m${position}-${Math.random()}`,
          ...change,
        }),
      );
    expect(await put(5, { kind: 'photo' })).toBeUndefined();
    expect(await put(6)).toBe(CHECK);
    expect(await put(0)).toBe(CHECK);
    expect(await put(1, { kind: 'gif' })).toBe(CHECK);
    expect(await put(2, { kind: 'photo', seconds: 3 })).toBe(CHECK);
    expect(await put(3, { kind: 'photo', posterKey: 'test/p.jpg' })).toBe(
      CHECK,
    );
    expect(await put(4, { kind: 'video', seconds: 3 })).toBeUndefined();
  });

  it('keeps each video in its own place in an update', async () => {
    const video = { updateId: s.update.id, position: 1 };
    await db.insert(updateMedia).values({ ...video, mediaKey: 'test/one.mp4' });
    expect(
      await refusal(() =>
        db.insert(updateMedia).values({ ...video, mediaKey: 'test/two.mp4' }),
      ),
    ).toBe(UNIQUE);
  });

  it('never holds more than one day of uploads for a member, nor more than the day allows (issue #557)', async () => {
    const day = (files: number, bytes: number) =>
      db.insert(dailyUploads).values({
        profileId: s.owner.id,
        day: '2026-01-01',
        files,
        bytes,
      });
    expect(await refusal(() => day(DAILY_UPLOAD_FILES + 1, 1))).toBe(CHECK);
    expect(await refusal(() => day(1, DAILY_UPLOAD_BYTES + 1))).toBe(CHECK);
    expect(await refusal(() => day(0, 1))).toBe(CHECK);
    expect(
      await refusal(() => day(DAILY_UPLOAD_FILES, DAILY_UPLOAD_BYTES)),
    ).toBeUndefined();
    expect(await refusal(() => day(1, 1))).toBe(UNIQUE);
  });

  it('counts one like and one view per person (R5, R6)', async () => {
    const row = { updateId: s.update.id, profileId: s.owner.id };
    await db.insert(updateLikes).values(row);
    await db.insert(updateViews).values(row);
    expect(await refusal(() => db.insert(updateLikes).values(row))).toBe(
      UNIQUE,
    );
    expect(await refusal(() => db.insert(updateViews).values(row))).toBe(
      UNIQUE,
    );
  });

  it('keeps comments trimmed, not empty, at most 500 characters (R6)', async () => {
    const comment = (body: string) =>
      db
        .insert(updateComments)
        .values({ updateId: s.update.id, profileId: s.owner.id, body });
    expect(await refusal(() => comment('x'.repeat(500)))).toBeUndefined();
    expect(await refusal(() => comment(''))).toBe(CHECK);
    expect(await refusal(() => comment(' padded '))).toBe(CHECK);
    expect(await refusal(() => comment('x'.repeat(501)))).toBe(CHECK);
  });

  it('keeps replies to one level, in the same update, and with the same words rules (decision 0086)', async () => {
    const comment = (fields: Partial<typeof updateComments.$inferInsert>) =>
      db
        .insert(updateComments)
        .values({
          updateId: s.update.id,
          profileId: s.owner.id,
          body: 'A comment',
          ...fields,
        })
        .returning();
    const [parent] = await comment({});
    const [other] = await db
      .insert(updates)
      .values({
        trainerId: s.trainer.id,
        horseId: s.horse.id,
        postedBy: s.trainer.id,
      })
      .returning();
    const [elsewhere] = await comment({ updateId: other!.id });

    const [reply] = await comment({ parentId: parent!.id });
    expect(reply).toMatchObject({ isReply: true, parentIsReply: false });
    expect(parent).toMatchObject({ isReply: false, parentIsReply: null });
    // A reply to a reply, a parent that does not exist, and a parent of another update are all refused.
    expect(await refusal(() => comment({ parentId: reply!.id }))).toBe(
      FOREIGN_KEY,
    );
    expect(
      await refusal(() =>
        comment({ parentId: '0197c8a0-0000-7000-8000-000000000000' }),
      ),
    ).toBe(FOREIGN_KEY);
    expect(await refusal(() => comment({ parentId: elsewhere!.id }))).toBe(
      FOREIGN_KEY,
    );
    // The 500-character rule covers replies too.
    expect(
      await refusal(() =>
        comment({ parentId: parent!.id, body: 'x'.repeat(501) }),
      ),
    ).toBe(CHECK);
    expect(
      await refusal(() => comment({ parentId: parent!.id, body: ' padded ' })),
    ).toBe(CHECK);
    // A comment cannot be turned into a reply of a reply afterwards either.
    expect(
      await refusal(() =>
        db
          .update(updateComments)
          .set({ parentId: reply!.id })
          .where(eq(updateComments.id, elsewhere!.id)),
      ),
    ).toBe(FOREIGN_KEY);
    // Deleting a comment for good takes its replies with it (account deletion, R21).
    await db.delete(updateComments).where(eq(updateComments.id, parent!.id));
    expect(
      await db
        .select()
        .from(updateComments)
        .where(eq(updateComments.id, reply!.id)),
    ).toEqual([]);
  });

  it('points a reply notification at its update, like a comment one (decision 0086)', async () => {
    const note = { profileId: s.owner.id, actorId: s.trainer.id };
    expect(
      await refusal(() =>
        db
          .insert(notifications)
          .values({ ...note, kind: 'newReply', updateId: s.update.id }),
      ),
    ).toBeUndefined();
    expect(
      await refusal(() =>
        db.insert(notifications).values({ ...note, kind: 'newReply' }),
      ),
    ).toBe(CHECK);
    expect(
      await refusal(() =>
        db.insert(notifications).values({
          profileId: s.owner.id,
          actorId: s.owner.id,
          kind: 'newReply',
          updateId: s.update.id,
        }),
      ),
    ).toBe(CHECK);
  });

  it('never lets anyone change or delete the admin record', async () => {
    const [row] = await db
      .insert(auditLog)
      .values({
        actorId: s.owner.id,
        action: 'hide',
        targetTable: 'updates',
        targetId: s.update.id,
      })
      .returning();
    expect(
      await refusal(() =>
        db
          .update(auditLog)
          .set({ action: 'restore' })
          .where(eq(auditLog.id, row!.id)),
      ),
    ).toBe(REFUSED);
    expect(
      await refusal(() => db.delete(auditLog).where(eq(auditLog.id, row!.id))),
    ).toBe(REFUSED);
    expect(
      await refusal(() => client.query('truncate app.audit_log cascade')),
    ).toBe(REFUSED);
  });

  it('takes only the known admin actions, closing a report included (decision 0075)', async () => {
    const entry = (action: string) =>
      db.insert(auditLog).values({
        actorId: s.owner.id,
        action,
        targetTable: 'reports',
        targetId: s.update.id,
      });
    expect(await refusal(() => entry('close_report'))).toBeUndefined();
    expect(await refusal(() => entry('delete_everything'))).toBe(CHECK);
  });

  it("keeps a trainer's win inside its limits and lists, a race once per horse, removed wins aside (decision 0088)", async () => {
    const win = {
      horseId: s.horse.id,
      addedBy: s.trainer.id,
      raceName: 'Test race',
      racecourse: 'Meydan',
      country: 'AE',
      raceDate: '2026-12-18',
    };
    const add = (change: Partial<typeof horseWins.$inferInsert> = {}) =>
      db
        .insert(horseWins)
        .values({ ...win, ...change })
        .returning();
    const [first] = await add({
      level: 'G2',
      jockey: 'Test jockey',
      metres: 1600,
      winningTime: '1:36.20',
      margin: '2 lengths',
      odds: '5/1',
      fieldSize: 12,
      surface: 'turf',
      prize: 'AED 100,000',
      report: 'Led all the way.',
    });
    for (const change of [
      { raceName: '' },
      { raceName: 'x'.repeat(121) },
      { raceName: ' Test race ' },
      { racecourse: 'x'.repeat(81) },
      { country: 'uae' },
      { raceDate: '1899-12-31' },
      { level: 'Group 2' },
      { jockey: '' },
      { jockey: 'x'.repeat(81) },
      { metres: 799 },
      { metres: 7201 },
      { winningTime: '1:72.00' },
      { margin: 'x'.repeat(41) },
      { odds: '5-1' },
      { fieldSize: 1 },
      { fieldSize: 41 },
      { surface: 'sand' },
      { prize: 'x'.repeat(41) },
      { report: '' },
      { report: 'x'.repeat(2001) },
      { report: ' Won. ' },
    ]) {
      expect(
        await refusal(() => add({ raceDate: '2026-12-01', ...change })),
        JSON.stringify(change),
      ).toBe(CHECK);
    }
    expect(await refusal(() => add())).toBe(UNIQUE);
    expect(await refusal(() => add({ raceName: 'TEST RACE' }))).toBe(UNIQUE);
    expect(
      await refusal(() => add({ raceDate: '2026-12-19' })),
    ).toBeUndefined();
    expect(
      await refusal(() =>
        add({ horseId: crypto.randomUUID(), raceDate: '2026-12-20' }),
      ),
    ).toBe(FOREIGN_KEY);
    expect(
      await refusal(() =>
        add({ addedBy: crypto.randomUUID(), raceDate: '2026-12-21' }),
      ),
    ).toBe(FOREIGN_KEY);

    await db
      .update(horseWins)
      .set({ deletedAt: new Date() })
      .where(eq(horseWins.id, first!.id));
    expect(await refusal(() => add())).toBeUndefined();
    // While the new one stays, the removed one cannot come back.
    expect(
      await refusal(() =>
        db
          .update(horseWins)
          .set({ deletedAt: null })
          .where(eq(horseWins.id, first!.id)),
      ),
    ).toBe(UNIQUE);
  });

  it('holds at most 200 wins for a horse, not counting removed ones, and refuses to bring one back past the limit (decision 0088)', async () => {
    const wonOn = (n: number) =>
      new Date(Date.UTC(2000, 0, 1 + n)).toISOString().slice(0, 10);
    const row = (n: number) => ({
      horseId: s.horse.id,
      addedBy: s.trainer.id,
      raceName: `Race ${n}`,
      racecourse: 'Meydan',
      country: 'AE',
      raceDate: wonOn(n),
    });
    const added = await db
      .insert(horseWins)
      .values(Array.from({ length: 200 }, (_, n) => row(n)))
      .returning({ id: horseWins.id });
    expect(await refusal(() => db.insert(horseWins).values(row(200)))).toBe(
      CHECK,
    );

    // A removed win frees a place; bringing it back while the horse is full is refused.
    await db
      .update(horseWins)
      .set({ deletedAt: new Date() })
      .where(eq(horseWins.id, added[0]!.id));
    expect(
      await refusal(() => db.insert(horseWins).values(row(200))),
    ).toBeUndefined();
    expect(
      await refusal(() =>
        db
          .update(horseWins)
          .set({ deletedAt: null })
          .where(eq(horseWins.id, added[0]!.id)),
      ),
    ).toBe(CHECK);
    // Another horse has its own 200.
    const [other] = await db
      .insert(horses)
      .values({
        slug: 'other-horse',
        name: 'Other Horse',
        addedBy: s.trainer.id,
      })
      .returning();
    expect(
      await refusal(() =>
        db.insert(horseWins).values({ ...row(0), horseId: other!.id }),
      ),
    ).toBeUndefined();
  });

  it('keeps every word of a win in English and Arabic, and its facts in racing format (R15, R16)', async () => {
    const win = {
      slug: 'test-win',
      horseId: s.publicHorse.id,
      raceDate: '2026-11-20',
      country: 'uae',
      raceNameEn: 'Test Stakes',
      raceNameAr: 'سباق تجريبي',
      racecourseEn: 'Meydan',
      racecourseAr: 'ميدان',
      categoryEn: 'Maiden race',
      categoryAr: 'سباق مبتدئين',
      reportEn: 'Won over 1,200m.',
      reportAr: 'فاز على مسافة 1200 متر.',
    };
    const add = (change: Partial<typeof wins.$inferInsert>) =>
      db.insert(wins).values({
        ...win,
        slug: `test-win-${Math.random().toString(36).slice(2, 8)}`,
        // The same horse, day and race name is one win, so each row gets its own race name.
        raceNameEn: `Test Stakes ${Math.random().toString(36).slice(2, 8)}`,
        ...change,
      });
    expect(
      await refusal(() => add({ winningTime: '1:26.2', grade: 'G1' })),
    ).toBeUndefined();
    expect(await refusal(() => add({ winningTime: '55.08' }))).toBeUndefined();
    expect(await refusal(() => add({ winningTime: '1:72.00' }))).toBe(CHECK);
    expect(await refusal(() => add({ grade: 'G4' }))).toBe(CHECK);
    expect(await refusal(() => add({ reportAr: '' }))).toBe(CHECK);
    expect(await refusal(() => add({ jockeyEn: 'Test Jockey' }))).toBe(CHECK);
  });

  it('keeps one meeting per racecourse a day, with each race once on its card', async () => {
    const [day] = await db
      .insert(raceDays)
      .values({ raceDate: '2026-12-04', venue: 'meydan' })
      .returning();
    expect(
      await refusal(() =>
        db.insert(raceDays).values({ raceDate: '2026-12-04', venue: 'meydan' }),
      ),
    ).toBe(UNIQUE);
    const race = {
      raceDayId: day!.id,
      breed: 'thoroughbred',
      metres: 1200,
      surface: 'dirt',
    };
    expect(
      await refusal(() =>
        db.insert(raceDayRaces).values({
          ...race,
          position: 1,
          number: 2,
          northernAge: 2,
          southernAge: 3,
        }),
      ),
    ).toBeUndefined();
    expect(
      await refusal(() =>
        db.insert(raceDayRaces).values({ ...race, position: 1 }),
      ),
    ).toBe(UNIQUE);
    expect(
      await refusal(() =>
        db.insert(raceDayRaces).values({
          ...race,
          position: 2,
          minAge: 3,
          andUp: true,
          northernAge: 2,
        }),
      ),
    ).toBe(CHECK);
    expect(
      await refusal(() =>
        db.insert(raceDayRaces).values({ ...race, position: 3, band: 'high' }),
      ),
    ).toBe(CHECK);
  });

  it('points each notification at exactly its subject, never about your own action (R10)', async () => {
    const note = { profileId: s.owner.id, actorId: s.trainer.id };
    expect(
      await refusal(() =>
        db
          .insert(notifications)
          .values({ ...note, kind: 'newPost', updateId: s.update.id }),
      ),
    ).toBeUndefined();
    expect(
      await refusal(() =>
        db.insert(notifications).values({ ...note, kind: 'newPost' }),
      ),
    ).toBe(CHECK);
    expect(
      await refusal(() =>
        db.insert(notifications).values({
          ...note,
          kind: 'horseAdded',
          horseId: s.horse.id,
          updateId: s.update.id,
        }),
      ),
    ).toBe(CHECK);
    expect(
      await refusal(() =>
        db
          .insert(notifications)
          .values({ ...note, kind: 'raceAdded', updateId: s.update.id }),
      ),
    ).toBe(CHECK);
    expect(
      await refusal(() =>
        db
          .insert(notifications)
          .values({ ...note, kind: 'unknown', updateId: s.update.id }),
      ),
    ).toBe(CHECK);
    expect(
      await refusal(() =>
        db.insert(notifications).values({
          profileId: s.owner.id,
          actorId: s.owner.id,
          kind: 'postLiked',
          updateId: s.update.id,
        }),
      ),
    ).toBe(CHECK);
  });

  it('points each report at exactly one thing, with a known reason, a checked explanation and one open report per person (decision 0075)', async () => {
    const report = (fields: Partial<typeof reports.$inferInsert>) =>
      db.insert(reports).values({
        reporterId: s.owner.id,
        kind: 'update',
        updateId: s.update.id,
        reason: 'spam',
        ...fields,
      });
    expect(await refusal(() => report({}))).toBeUndefined();
    // The same person, the same thing, still open.
    expect(await refusal(() => report({ reason: 'abuse' }))).toBe(UNIQUE);
    expect(
      await refusal(() => report({ reporterId: s.otherTrainer.id })),
    ).toBeUndefined();
    expect(await refusal(() => report({ kind: 'comment' }))).toBe(CHECK);
    const account = { kind: 'member', updateId: null, profileId: s.owner.id };
    expect(
      await refusal(() =>
        report({ ...account, updateId: s.update.id, reporterId: s.trainer.id }),
      ),
    ).toBe(CHECK);
    // Nobody reports their own account.
    expect(await refusal(() => report(account))).toBe(CHECK);
    expect(
      await refusal(() => report({ ...account, reporterId: s.trainer.id })),
    ).toBeUndefined();
    const other = { reporterId: s.trainer.id };
    expect(await refusal(() => report({ ...other, reason: 'boring' }))).toBe(
      CHECK,
    );
    expect(await refusal(() => report({ ...other, reason: 'other' }))).toBe(
      CHECK,
    );
    expect(await refusal(() => report({ ...other, details: ' padded ' }))).toBe(
      CHECK,
    );
    expect(
      await refusal(() => report({ ...other, details: 'x'.repeat(501) })),
    ).toBe(CHECK);
    // A closed report says who closed it, when and what they did; an open one says none of it.
    const closed = {
      state: 'closed',
      closedBy: s.owner.id,
      closedAt: new Date(),
    };
    expect(await refusal(() => report({ ...other, state: 'closed' }))).toBe(
      CHECK,
    );
    expect(await refusal(() => report({ ...other, action: 'no_action' }))).toBe(
      CHECK,
    );
    expect(
      await refusal(() => report({ ...other, ...closed, action: 'shrug' })),
    ).toBe(CHECK);
    expect(
      await refusal(() => report({ ...other, ...closed, action: 'no_action' })),
    ).toBeUndefined();
    // Once the earlier report is closed, the same person may report it again.
    expect(
      await refusal(() =>
        report({ ...other, reason: 'other', details: 'Again' }),
      ),
    ).toBeUndefined();
    // A deleted update takes its reports with it; the account report stays.
    await db.delete(updates).where(eq(updates.id, s.update.id));
    const left = await db
      .select({ kind: reports.kind })
      .from(reports)
      .where(
        inArray(reports.reporterId, [
          s.owner.id,
          s.trainer.id,
          s.otherTrainer.id,
        ]),
      );
    expect(left).toEqual([{ kind: 'member' }]);
  });

  it("keeps the app's tables, value lists and admin lock in the app schema, apart from the public content (decision 0063)", async () => {
    const { rows } = await client.query<{
      kind: string;
      schema: string;
      name: string;
    }>(
      `select 'table' as kind, table_schema as schema, table_name as name from information_schema.tables
         where table_schema in ('public', 'app', 'content') and table_type = 'BASE TABLE'
       union all
       select 'list', n.nspname, t.typname from pg_type t join pg_namespace n on n.oid = t.typnamespace
         where t.typtype = 'e' and n.nspname in ('public', 'app')
       union all
       select 'function', n.nspname, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname in ('public', 'app', 'content')`,
    );
    const namesOf = (kind: string, schema: string) =>
      rows
        .filter((row) => row.kind === kind && row.schema === schema)
        .map((row) => row.name)
        .sort();
    expect(namesOf('table', 'app')).toEqual([
      'audit_log',
      'daily_uploads',
      'devices',
      'horse_trainers',
      'horse_wins',
      'horses',
      'notifications',
      'profiles',
      'race_entries',
      'reports',
      'update_comments',
      'update_likes',
      'update_media',
      'update_views',
      'updates',
    ]);
    expect(namesOf('table', 'content')).toEqual([
      'horses',
      'race_day_races',
      'race_days',
      'stable_facts',
      'trainer_horses',
      'trainers',
      'win_trainers',
      'wins',
    ]);
    expect(namesOf('table', 'public')).toEqual([]);
    expect(namesOf('list', 'app')).toEqual(['account_status', 'role']);
    expect(namesOf('function', 'app')).toEqual([
      'audit_log_refuse_change',
      'horse_wins_at_most_200',
      'review_mark_is_fixed',
    ]);
    expect(namesOf('function', 'content')).toEqual(['touch_row']);
    expect(namesOf('list', 'public')).toEqual([]);
    expect(namesOf('function', 'public')).toEqual([]);
  });

  describe('the public content (decisions 0063 and 0092)', () => {
    const trainer = (change: Partial<typeof trainers.$inferInsert> = {}) =>
      db
        .insert(trainers)
        .values({
          slug: `t-${Math.random().toString(36).slice(2, 8)}`,
          fullName: `Name ${Math.random().toString(36).slice(2, 8)}`,
          fullNameAr: 'اسم',
          country: 'france',
          position: 1000 + Math.floor(Math.random() * 1_000_000),
          ...change,
        })
        .returning();
    const horse = (change: Partial<typeof contentHorses.$inferInsert> = {}) =>
      db
        .insert(contentHorses)
        .values({
          slug: `h-${Math.random().toString(36).slice(2, 8)}`,
          name: `Horse ${Math.random().toString(36).slice(2, 8).replace(/[0-9]/g, 'x')}`,
          ...change,
        })
        .returning();

    it('keeps a trainer’s words, photo and place inside their limits', async () => {
      expect(await refusal(() => trainer())).toBeUndefined();
      expect(await refusal(() => trainer({ fullName: 'X' }))).toBe(CHECK);
      expect(await refusal(() => trainer({ fullNameAr: '' }))).toBe(CHECK);
      expect(await refusal(() => trainer({ position: 0 }))).toBe(CHECK);
      expect(await refusal(() => trainer({ knownFor: 'x'.repeat(31) }))).toBe(
        CHECK,
      );
      expect(await refusal(() => trainer({ bioEn: 'Only English' }))).toBe(
        CHECK,
      );
      expect(
        await refusal(() => trainer({ bioEn: 'x'.repeat(241), bioAr: 'نص' })),
      ).toBe(CHECK);
      expect(
        await refusal(() => trainer({ bioEn: 'Trains horses', bioAr: 'يدرب' })),
      ).toBeUndefined();
      expect(await refusal(() => trainer({ photoAltEn: 'A photo' }))).toBe(
        CHECK,
      );
    });

    it('keeps a trainer’s photo in its own folder and described', async () => {
      const [row] = await trainer();
      const key = (folder: string) => `${folder}/${row!.id}/photo.jpg`;
      const alt = { photoAltEn: 'A trainer', photoAltAr: 'مدرب' };
      const set = (change: Partial<typeof trainers.$inferInsert>) =>
        db.update(trainers).set(change).where(eq(trainers.id, row!.id));
      expect(
        await refusal(() => set({ photoKey: key('content/trainers'), ...alt })),
      ).toBeUndefined();
      expect(
        await refusal(() => set({ photoKey: key('content/wins'), ...alt })),
      ).toBe(CHECK);
      expect(
        await refusal(() => set({ photoKey: key('horses'), ...alt })),
      ).toBe(CHECK);
      expect(
        await refusal(() =>
          set({
            photoKey: `content/trainers/${row!.id}/photo.svg`,
            ...alt,
          }),
        ),
      ).toBe(CHECK);
      expect(
        await refusal(() =>
          set({
            photoKey: key('content/trainers'),
            photoAltEn: null,
            photoAltAr: null,
          }),
        ),
      ).toBe(CHECK);
    });

    it('gives a place in a country once, and a name once among the shown trainers', async () => {
      await trainer({
        slug: 'dup-a',
        fullName: 'Dup Name',
        country: 'uk',
        position: 900_001,
      });
      expect(
        await refusal(() =>
          trainer({ fullName: 'Other Name', country: 'uk', position: 900_001 }),
        ),
      ).toBe(UNIQUE);
      expect(
        await refusal(() => trainer({ country: 'france', position: 900_001 })),
      ).toBeUndefined();
      expect(await refusal(() => trainer({ fullName: 'DUP name' }))).toBe(
        UNIQUE,
      );
      expect(await refusal(() => trainer({ slug: 'dup-a' }))).toBe(UNIQUE);
      // A hidden trainer gives its place and name back, but never its link.
      await db
        .update(trainers)
        .set({ deletedAt: new Date() })
        .where(eq(trainers.slug, 'dup-a'));
      expect(
        await refusal(() =>
          trainer({ fullName: 'Dup Name', country: 'uk', position: 900_001 }),
        ),
      ).toBeUndefined();
      expect(await refusal(() => trainer({ slug: 'dup-a' }))).toBe(UNIQUE);
    });

    it('keeps a public horse’s name in the stable’s letters and gives it once, whatever the capitals', async () => {
      expect(
        await refusal(() => horse({ name: 'Al Aseel', bredIn: 'USA' })),
      ).toBeUndefined();
      expect(await refusal(() => horse({ name: 'AL ASEEL' }))).toBe(UNIQUE);
      expect(
        await refusal(() => horse({ name: 'N. Au Dessus' })),
      ).toBeUndefined();
      expect(await refusal(() => horse({ name: 'Horse 2' }))).toBe(CHECK);
      expect(await refusal(() => horse({ name: 'x'.repeat(31) }))).toBe(CHECK);
      expect(await refusal(() => horse({ bredIn: 'FRA' }))).toBe(CHECK);
      expect(await refusal(() => horse({ slug: 'Bad Slug' }))).toBe(CHECK);
    });

    it('lists a trainer’s horses in order, each horse once, each place once', async () => {
      const [t] = await trainer();
      const [one] = await horse();
      const [two] = await horse();
      const link = (horseId: string, position: number) =>
        db
          .insert(trainerHorses)
          .values({ trainerId: t!.id, horseId, position });
      expect(await refusal(() => link(one!.id, 1))).toBeUndefined();
      expect(await refusal(() => link(one!.id, 2))).toBe(UNIQUE);
      expect(await refusal(() => link(two!.id, 1))).toBe(UNIQUE);
      expect(await refusal(() => link(two!.id, 0))).toBe(CHECK);
      expect(await refusal(() => link(two!.id, 2))).toBeUndefined();
    });

    it('keeps a win’s optional words in both languages, its figures in range and its photos described', async () => {
      const win = {
        slug: 'content-win',
        horseId: s.publicHorse.id,
        raceDate: '2026-11-20',
        country: 'uae',
        raceNameEn: 'Test Stakes',
        raceNameAr: 'سباق',
        racecourseEn: 'Meydan',
        racecourseAr: 'ميدان',
        categoryEn: 'Maiden race',
        categoryAr: 'سباق مبتدئين',
      };
      const add = (change: Partial<typeof wins.$inferInsert> = {}) =>
        db
          .insert(wins)
          .values({
            ...win,
            slug: `content-win-${Math.random().toString(36).slice(2, 8)}`,
            raceNameEn: `Test Stakes ${Math.random().toString(36).slice(2, 8)}`,
            ...change,
          })
          .returning();
      expect(await refusal(() => add())).toBeUndefined();
      expect(
        await refusal(() =>
          add({
            marginEn: '2.57 lengths',
            marginAr: '2.57 طول',
            goingEn: 'Good-soft',
            goingAr: 'جيد لين',
            otherTrainerEn: 'Ali Mohamed',
            otherTrainerAr: 'علي محمد',
            fieldSize: 16,
            prizeAed: 300_000,
            photoFocusX: 45,
          }),
        ),
      ).toBeUndefined();
      expect(await refusal(() => add({ marginEn: '2.57 lengths' }))).toBe(
        CHECK,
      );
      expect(await refusal(() => add({ goingAr: 'جيد' }))).toBe(CHECK);
      expect(await refusal(() => add({ otherTrainerEn: 'Ali Mohamed' }))).toBe(
        CHECK,
      );
      expect(await refusal(() => add({ reportEn: 'Only English' }))).toBe(
        CHECK,
      );
      expect(await refusal(() => add({ fieldSize: 1 }))).toBe(CHECK);
      expect(await refusal(() => add({ fieldSize: 41 }))).toBe(CHECK);
      expect(await refusal(() => add({ prizeAed: -1 }))).toBe(CHECK);
      expect(await refusal(() => add({ photoFocusX: 101 }))).toBe(CHECK);
      expect(await refusal(() => add({ surface: 'sand' }))).toBe(CHECK);
      expect(await refusal(() => add({ newsPhotoAltEn: 'A photo' }))).toBe(
        CHECK,
      );
      expect(await refusal(() => add({ horseId: randomUUID() }))).toBe(
        FOREIGN_KEY,
      );

      const [row] = await add();
      const set = (change: Partial<typeof wins.$inferInsert>) =>
        db.update(wins).set(change).where(eq(wins.id, row!.id));
      const alt = { photoAltEn: 'A win', photoAltAr: 'فوز' };
      expect(
        await refusal(() =>
          set({ photoKey: `content/wins/${row!.id}/a.jpg`, ...alt }),
        ),
      ).toBeUndefined();
      expect(
        await refusal(() =>
          set({ photoKey: `content/wins-news/${row!.id}/a.jpg` }),
        ),
      ).toBe(CHECK);
      expect(
        await refusal(() =>
          set({
            newsPhotoKey: `content/wins-news/${row!.id}/a.jpg`,
            newsPhotoAltEn: 'News',
            newsPhotoAltAr: 'خبر',
          }),
        ),
      ).toBeUndefined();
      expect(
        await refusal(() =>
          set({ newsPhotoKey: `content/wins/${row!.id}/a.jpg` }),
        ),
      ).toBe(CHECK);
    });

    it('gives a win’s link once, even when the win is hidden', async () => {
      const win = {
        horseId: s.publicHorse.id,
        raceDate: '2026-11-20',
        country: 'uae',
        raceNameEn: 'Test Stakes',
        raceNameAr: 'سباق',
        racecourseEn: 'Meydan',
        racecourseAr: 'ميدان',
        categoryEn: 'Maiden race',
        categoryAr: 'سباق مبتدئين',
        slug: 'link-once',
      };
      await db.insert(wins).values({ ...win, deletedAt: new Date() });
      expect(await refusal(() => db.insert(wins).values(win))).toBe(UNIQUE);
    });

    it('holds one set of stable figures only, none negative', async () => {
      const figures = {
        horsesTotal: 103,
        stables: 14,
        countries: 4,
        winsTotal: 29,
        uaeWins: 16,
        uaeRuns: 82,
        uaePlacings: 19,
        uaePrizeAed: 2_280_470,
        franceWins: 8,
        ukWins: 5,
        europePlacings: 28,
        asOf: '2026-12-12',
      };
      await db.delete(stableFacts);
      expect(
        await refusal(() => db.insert(stableFacts).values(figures)),
      ).toBeUndefined();
      expect(await refusal(() => db.insert(stableFacts).values(figures))).toBe(
        UNIQUE,
      );
      expect(
        await refusal(() => db.update(stableFacts).set({ ukWins: -1 })),
      ).toBe(CHECK);
    });

    it('moves the version and the time on every change, by itself', async () => {
      const [row] = await trainer();
      expect(row!.version).toBe(1);
      await client.query('select pg_sleep(0.01)');
      const [changed] = await db
        .update(trainers)
        .set({ knownFor: 'A horse' })
        .where(eq(trainers.id, row!.id))
        .returning();
      expect(changed!.version).toBe(2);
      expect(changed!.updatedAt.getTime()).toBeGreaterThan(
        row!.updatedAt.getTime(),
      );
      // Even a change that tries to set the version itself cannot hold it back.
      const [forced] = await db
        .update(trainers)
        .set({ version: 1 })
        .where(eq(trainers.id, row!.id))
        .returning();
      expect(forced!.version).toBe(3);
      const [h] = await horse();
      const [hidden] = await db
        .update(contentHorses)
        .set({ deletedAt: new Date() })
        .where(eq(contentHorses.id, h!.id))
        .returning();
      expect(hidden!.version).toBe(2);
    });

    it('lets the admin record say create, update and reorder', async () => {
      for (const action of ['create', 'update', 'reorder']) {
        expect(
          await refusal(() =>
            db.insert(auditLog).values({
              actorId: s.owner.id,
              action,
              targetTable: 'trainers',
              targetId: s.team.id,
            }),
          ),
        ).toBeUndefined();
      }
      expect(
        await refusal(() =>
          db.insert(auditLog).values({
            actorId: s.owner.id,
            action: 'publish',
            targetTable: 'trainers',
            targetId: s.team.id,
          }),
        ),
      ).toBe(CHECK);
    });
  });

  it('registers each phone once, on a known platform', async () => {
    expect(
      await refusal(() =>
        db.insert(devices).values({ platform: 'ios', pushToken: 'test-token' }),
      ),
    ).toBeUndefined();
    expect(
      await refusal(() =>
        db
          .insert(devices)
          .values({ platform: 'android', pushToken: 'test-token' }),
      ),
    ).toBe(UNIQUE);
    expect(
      await refusal(() =>
        db
          .insert(devices)
          .values({ platform: 'windows', pushToken: 'other-token' }),
      ),
    ).toBe(CHECK);
    expect(
      await refusal(() =>
        db
          .insert(devices)
          .values({ platform: 'ios', pushToken: 'third', language: 'fr' }),
      ),
    ).toBe(CHECK);
    expect(
      await refusal(() =>
        db.insert(devices).values({
          platform: 'ios',
          pushToken: 'fourth',
          installKeyHash: 'the key itself',
        }),
      ),
    ).toBe(CHECK);
  });

  // Spaces around words, hidden control characters and signs that are not letters get past a bug in our API, so the database refuses them too.
  describe('clean words, whoever writes them', () => {
    const horseName = (name: string, slug: string) =>
      db.insert(horses).values({ slug, name, addedBy: s.trainer.id });
    const publicHorseName = (name: string, slug: string) =>
      db.insert(contentHorses).values({ slug, name });
    const person = (fullName: string) =>
      db.insert(profiles).values({
        cognitoId: `c-${Math.random().toString(36).slice(2, 10)}`,
        email: `p${Math.random().toString(36).slice(2, 10)}@example.com`,
        fullName,
        role: 'owner',
      });

    it('refuses a member name with spaces around it or a control character', async () => {
      expect(await refusal(() => person('Khadija Al Maktoum'))).toBeUndefined();
      expect(await refusal(() => person(' Khadija'))).toBe(CHECK);
      expect(await refusal(() => person('Khadija '))).toBe(CHECK);
      expect(await refusal(() => person('Khadija\nAl Maktoum'))).toBe(CHECK);
      expect(await refusal(() => person('Khadija\u0007'))).toBe(CHECK);
      expect(await refusal(() => person('Khadija\u0085Al'))).toBe(CHECK);
    });

    it('refuses the times and divide signs in a horse name, and spaces around it', async () => {
      expect(
        await refusal(() => horseName('Étoile Ñandú', 'e-n')),
      ).toBeUndefined();
      expect(await refusal(() => horseName('Star \u00D7 Moon', 'star-x'))).toBe(
        CHECK,
      );
      expect(await refusal(() => horseName('Star \u00F7 Moon', 'star-d'))).toBe(
        CHECK,
      );
      expect(await refusal(() => horseName(' Star', 'star-lead'))).toBe(CHECK);
      expect(await refusal(() => horseName('Star ', 'star-trail'))).toBe(CHECK);
      expect(
        await refusal(() => publicHorseName('Étoile Ñandú', 'pub-e-n')),
      ).toBeUndefined();
      expect(
        await refusal(() => publicHorseName('Star \u00D7 Moon', 'pub-star-x')),
      ).toBe(CHECK);
      expect(
        await refusal(() => publicHorseName('Star ', 'pub-star-trail')),
      ).toBe(CHECK);
    });

    it('refuses a trainer name, biography or photo description with spaces around it', async () => {
      const add = (change: Partial<typeof trainers.$inferInsert>) =>
        db.insert(trainers).values({
          slug: `t-${Math.random().toString(36).slice(2, 8)}`,
          fullName: `Name ${Math.random().toString(36).slice(2, 8)}`,
          fullNameAr: 'اسم',
          country: 'france',
          position: 2_000_000 + Math.floor(Math.random() * 1_000_000),
          ...change,
        });
      expect(await refusal(() => add({ fullName: ' Karl Burke' }))).toBe(CHECK);
      expect(await refusal(() => add({ fullNameAr: 'اسم ' }))).toBe(CHECK);
      expect(
        await refusal(() => add({ bioEn: 'Trains horses ', bioAr: 'يدرب' })),
      ).toBe(CHECK);
      expect(
        await refusal(() => add({ bioEn: 'Trains horses', bioAr: ' يدرب' })),
      ).toBe(CHECK);
      const photo = () => {
        const id = randomUUID();
        return { id, photoKey: `content/trainers/${id}/a.jpg` };
      };
      expect(
        await refusal(() =>
          add({ ...photo(), photoAltEn: 'A trainer', photoAltAr: 'مدرب' }),
        ),
      ).toBeUndefined();
      expect(
        await refusal(() =>
          add({ ...photo(), photoAltEn: ' A trainer', photoAltAr: 'مدرب' }),
        ),
      ).toBe(CHECK);
    });

    it('keeps the rating band low to high, and a race name trimmed', async () => {
      const [day] = await db
        .insert(raceDays)
        .values({ raceDate: '2026-12-05', venue: 'meydan' })
        .returning();
      const race = (
        position: number,
        change: Partial<typeof raceDayRaces.$inferInsert>,
      ) =>
        db.insert(raceDayRaces).values({
          raceDayId: day!.id,
          position,
          breed: 'thoroughbred',
          metres: 1200,
          surface: 'dirt',
          ...change,
        });
      expect(await refusal(() => race(1, { band: '70-90' }))).toBeUndefined();
      expect(await refusal(() => race(2, { band: '80-80' }))).toBeUndefined();
      expect(await refusal(() => race(3, { band: '90-70' }))).toBe(CHECK);
      expect(await refusal(() => race(4, { name: ' Dubai Cup' }))).toBe(CHECK);
      expect(
        await refusal(() => race(5, { name: 'Dubai Cup' })),
      ).toBeUndefined();
    });

    it('refuses a win before the year 1900', async () => {
      const win = (raceDate: string) =>
        db.insert(wins).values({
          slug: `old-${Math.random().toString(36).slice(2, 8)}`,
          horseId: s.publicHorse.id,
          raceDate,
          country: 'uae',
          raceNameEn: 'Test Stakes',
          raceNameAr: 'سباق',
          racecourseEn: 'Meydan',
          racecourseAr: 'ميدان',
          categoryEn: 'Maiden race',
          categoryAr: 'سباق مبتدئين',
        });
      expect(await refusal(() => win('1899-12-31'))).toBe(CHECK);
      expect(await refusal(() => win('1900-01-01'))).toBeUndefined();
    });
  });
});
