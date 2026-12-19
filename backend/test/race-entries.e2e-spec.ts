import type { INestApplication } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import {
  auditLog,
  notifications,
  raceEntries,
  profiles,
} from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
import { daysFromToday } from './support/dates.js';
import { seedStable } from './support/seed.js';

describe('Race entries (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const race = (fields: Record<string, unknown> = {}) => ({
    horseId: s.horseOne.id,
    raceName: 'Test Stakes',
    racecourse: 'Meydan',
    raceDate: daysFromToday(7),
    ...fields,
  });
  const add = (token: string, fields?: Record<string, unknown>) =>
    request(server()).post('/race-entries').set(as(token)).send(race(fields));
  const edit = (token: string, id: string, body: Record<string, unknown>) =>
    request(server()).patch(`/race-entries/${id}`).set(as(token)).send(body);

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'races');
  });
  afterAll(() => app.close());

  it('lets a trainer enter their own horse, with checked limits (R7)', async () => {
    const res = await add(s.token.one, {
      startTime: '19:30',
      metres: 1600,
    }).expect(201);
    expect(res.body).toMatchObject({
      raceName: 'Test Stakes',
      startTime: '19:30:00',
      metres: 1600,
      horse: { id: s.horseOne.id },
      trainer: { id: s.accounts.one.id },
    });
  });

  it("answers 'not found' for a horse the trainer does not train (R7)", () =>
    add(s.token.one, { horseId: s.horseTwo.id }).expect(404));

  it('refuses a date in the past, a distance out of range and owners adding races', async () => {
    await add(s.token.one, { raceDate: daysFromToday(-1) }).expect(400);
    await add(s.token.one, { metres: 799 }).expect(400);
    await add(s.token.owner).expect(403);
  });

  it('shows a trainer only their own races, and owners every race with trainer ticks (R3, R8)', async () => {
    const own = await request(server())
      .get('/race-entries')
      .set(as(s.token.two))
      .expect(200);
    expect(own.body.items).toEqual([]);

    const all = await request(server())
      .get('/race-entries')
      .set(as(s.token.owner))
      .expect(200);
    expect(all.body.items.length).toBeGreaterThan(0);

    const ticked = await request(server())
      .get('/race-entries')
      .query({ trainerId: s.accounts.two.id })
      .set(as(s.token.owner))
      .expect(200);
    expect(ticked.body.items).toEqual([]);
  });

  it('lists soonest first, page by page', async () => {
    await add(s.token.one, { raceDate: daysFromToday(1) }).expect(201);
    await add(s.token.one, { raceDate: daysFromToday(30) }).expect(201);
    const first = await request(server())
      .get('/race-entries?limit=2')
      .set(as(s.token.one))
      .expect(200);
    expect(
      first.body.items.map((r: { raceDate: string }) => r.raceDate),
    ).toEqual([daysFromToday(1), daysFromToday(7)]);
    const rest = await request(server())
      .get('/race-entries')
      .query({ limit: 2, after: first.body.next })
      .set(as(s.token.one))
      .expect(200);
    expect(
      rest.body.items.map((r: { raceDate: string }) => r.raceDate),
    ).toEqual([daysFromToday(30)]);
    expect(rest.body.next).toBeNull();
  });

  it('opens one race for its trainer, owners and the admin, and hides it from another trainer (R3)', async () => {
    const { body: entry } = await add(s.token.one, {
      raceName: 'Single Page Stakes',
      raceDate: daysFromToday(15),
      startTime: '18:45',
      metres: 2000,
    }).expect(201);
    const read = (token: string) =>
      request(server()).get(`/race-entries/${entry.id}`).set(as(token));

    const own = await read(s.token.one).expect(200);
    expect(own.body).toEqual({
      id: entry.id,
      raceName: 'Single Page Stakes',
      racecourse: 'Meydan',
      raceDate: daysFromToday(15),
      startTime: '18:45:00',
      metres: 2000,
      raceClass: null,
      trainer: { id: s.accounts.one.id, fullName: 'Races Trainer One' },
      horse: { id: s.horseOne.id, slug: 'races-star', name: 'Races Star' },
    });
    expect((await read(s.token.owner).expect(200)).body).toEqual(own.body);
    expect((await read(s.token.admin).expect(200)).body).toEqual(own.body);

    const hidden = await read(s.token.two).expect(404);
    expect(hidden.body.message).toBe('Race not found');
  });

  it('refuses a wrong race id and a signed-out caller when opening one race', async () => {
    await request(server())
      .get('/race-entries/not-a-race')
      .set(as(s.token.one))
      .expect(400);
    await request(server())
      .get('/race-entries/00000000-0000-4000-8000-000000000000')
      .set(as(s.token.owner))
      .expect(404);
    await request(server())
      .get('/race-entries/00000000-0000-4000-8000-000000000000')
      .expect(401);
  });

  it('answers "not found" to everyone for a removed race (decision 2)', async () => {
    const { body: entry } = await add(s.token.one, {
      raceName: 'Removed Page Stakes',
      raceDate: daysFromToday(16),
    }).expect(201);
    await request(server())
      .delete(`/race-entries/${entry.id}`)
      .set(as(s.token.one))
      .expect(204);
    for (const token of [s.token.one, s.token.owner, s.token.admin])
      await request(server())
        .get(`/race-entries/${entry.id}`)
        .set(as(token))
        .expect(404);
  });

  it('lets only the trainer remove their own race, and records it (decision 2)', async () => {
    const { body: entry } = await add(s.token.one, {
      raceName: 'Removal Test',
    }).expect(201);
    await request(server())
      .delete(`/race-entries/${entry.id}`)
      .set(as(s.token.two))
      .expect(404);
    await request(server())
      .delete(`/race-entries/${entry.id}`)
      .set(as(s.token.owner))
      .expect(403);
    await request(server())
      .delete(`/race-entries/${entry.id}`)
      .set(as(s.token.one))
      .expect(204);
    await request(server())
      .delete(`/race-entries/${entry.id}`)
      .set(as(s.token.one))
      .expect(404);

    const records = await db
      .select()
      .from(auditLog)
      .where(and(eq(auditLog.targetId, entry.id), eq(auditLog.action, 'hide')));
    expect(records).toHaveLength(1);
    expect(records[0]!.actorId).toBe(s.accounts.one.id);
  });

  it('keeps a trainer made an owner on their old races, without a trainer’s say over them (decision 0063)', async () => {
    const { body: entry } = await add(s.token.two, {
      horseId: s.horseTwo.id,
      raceName: 'Role Change Test',
    }).expect(201);
    // No way in the API changes a role any more; set it in the database, as an old account might hold it.
    const makeRole = (role: 'owner' | 'trainer') =>
      db
        .update(profiles)
        .set({ role })
        .where(eq(profiles.id, s.accounts.two.id));
    await makeRole('owner');
    try {
      const list = await request(server())
        .get('/race-entries')
        .query({ trainerId: s.accounts.two.id })
        .set(as(s.token.two))
        .expect(200);
      expect(list.body.items).toEqual([
        expect.objectContaining({
          id: entry.id,
          trainer: { id: s.accounts.two.id, fullName: 'Races Trainer Two' },
        }),
      ]);
      await request(server())
        .delete(`/race-entries/${entry.id}`)
        .set(as(s.token.two))
        .expect(403);
    } finally {
      await makeRole('trainer');
    }
  });

  // Trainers may post 20 times a minute, so these cases share the posting between both trainers.
  it('refuses the same race twice, whatever the capitals and spaces (R7)', async () => {
    const same = {
      horseId: s.horseTwo.id,
      raceName: 'Double Tap Stakes',
      raceDate: daysFromToday(10),
    };
    await add(s.token.two, same).expect(201);
    const again = await add(s.token.two, same).expect(409);
    expect(again.body.message).toBe('This race is already added');
    await add(s.token.two, {
      ...same,
      raceName: '  double tap STAKES ',
    }).expect(409);

    await add(s.token.two, { ...same, raceDate: daysFromToday(11) }).expect(
      201,
    );
    await add(s.token.one, { ...same, horseId: s.horseOne.id }).expect(201);
  });

  it("still answers 'not found' when another trainer's horse already has that race (R3, R7)", async () => {
    const theirs = {
      raceName: 'Their Own Stakes',
      raceDate: daysFromToday(14),
    };
    await add(s.token.one, theirs).expect(201);
    const res = await add(s.token.two, theirs).expect(404);
    expect(res.body.message).toBe('Horse not found');
  });

  it('saves one race when two taps arrive at the same time (R7)', async () => {
    const same = {
      raceName: 'Same Moment Stakes',
      raceDate: daysFromToday(12),
    };
    const answers = await Promise.all([
      add(s.token.one, same),
      add(s.token.one, same),
    ]);
    expect(answers.map((res) => res.status).sort((a, b) => a - b)).toEqual([
      201, 409,
    ]);
    const rows = await db
      .select({ id: raceEntries.id })
      .from(raceEntries)
      .where(eq(raceEntries.raceName, same.raceName));
    expect(rows).toHaveLength(1);
  });

  it('lets a removed race be added again, and keeps the old one hidden while the new one stays (R7)', async () => {
    const same = {
      horseId: s.horseTwo.id,
      raceName: 'Second Chance Stakes',
      raceDate: daysFromToday(13),
    };
    const { body: old } = await add(s.token.two, same).expect(201);
    await request(server())
      .delete(`/race-entries/${old.id}`)
      .set(as(s.token.two))
      .expect(204);
    const { body: added } = await add(s.token.two, same).expect(201);

    const restore = () =>
      request(server())
        .post(`/race-entries/${old.id}/restore`)
        .set(as(s.token.admin));
    const refused = await restore().expect(409);
    expect(refused.body.message).toBe('An identical race is already added');
    const [stillHidden] = await db
      .select({ deletedAt: raceEntries.deletedAt })
      .from(raceEntries)
      .where(eq(raceEntries.id, old.id));
    expect(stillHidden!.deletedAt).not.toBeNull();
    const restoreRecords = await db
      .select()
      .from(auditLog)
      .where(
        and(eq(auditLog.targetId, old.id), eq(auditLog.action, 'restore')),
      );
    expect(restoreRecords).toEqual([]);

    await request(server())
      .delete(`/race-entries/${added.id}`)
      .set(as(s.token.two))
      .expect(204);
    await restore().expect(204);
    await restore().expect(404);
  });

  it('lets a trainer edit their own race, without notifying anyone again (issue #284)', async () => {
    const { body: entry } = await add(s.token.one, {
      raceName: 'Edit Me Stakes',
      raceDate: daysFromToday(20),
    }).expect(201);
    const told = () =>
      db
        .select({ id: notifications.id })
        .from(notifications)
        .where(eq(notifications.raceEntryId, entry.id));
    const toldBefore = (await told()).length;

    const edited = await edit(s.token.one, entry.id, {
      horseId: s.horseOne.id,
      raceName: '  Edited Stakes ',
      racecourse: 'Jebel Ali',
      raceDate: daysFromToday(21),
      startTime: '20:15',
      metres: 1400,
      raceClass: 'Group 3',
    }).expect(200);
    const expected = {
      id: entry.id,
      raceName: 'Edited Stakes',
      racecourse: 'Jebel Ali',
      raceDate: daysFromToday(21),
      startTime: '20:15:00',
      metres: 1400,
      raceClass: 'Group 3',
      trainer: { id: s.accounts.one.id, fullName: 'Races Trainer One' },
      horse: { id: s.horseOne.id, slug: 'races-star', name: 'Races Star' },
    };
    expect(edited.body).toEqual(expected);
    const read = await request(server())
      .get(`/race-entries/${entry.id}`)
      .set(as(s.token.one))
      .expect(200);
    expect(read.body).toEqual(expected);
    expect(await told()).toHaveLength(toldBefore);

    // The app sends the whole race, so a field left out is cleared.
    const cleared = await edit(s.token.one, entry.id, {
      horseId: s.horseOne.id,
      raceName: 'Edited Stakes',
      racecourse: 'Jebel Ali',
      raceDate: daysFromToday(21),
    }).expect(200);
    expect(cleared.body).toMatchObject({
      startTime: null,
      metres: null,
      raceClass: null,
    });
  });

  it('refuses an edit from anyone but the race’s trainer, and a wrong id, body or horse (R3, R7)', async () => {
    const { body: entry } = await add(s.token.one, {
      raceName: 'Locked Stakes',
      raceDate: daysFromToday(22),
    }).expect(201);
    const change = race({ raceName: 'Changed Stakes' });

    const otherTrainer = await edit(s.token.two, entry.id, {
      ...change,
      horseId: s.horseTwo.id,
    }).expect(404);
    expect(otherTrainer.body.message).toBe('Race not found');
    await edit(s.token.owner, entry.id, change).expect(403);
    await edit(s.token.admin, entry.id, change).expect(403);

    await edit(s.token.one, 'not-a-race', change).expect(400);
    await edit(s.token.one, entry.id, {
      ...change,
      raceDate: daysFromToday(-1),
    }).expect(400);
    await edit(s.token.one, entry.id, { ...change, metres: 799 }).expect(400);
    await edit(s.token.one, entry.id, { horseId: s.horseOne.id }).expect(400);
    const notTheirs = await edit(s.token.one, entry.id, {
      ...change,
      horseId: s.horseTwo.id,
    }).expect(404);
    expect(notTheirs.body.message).toBe('Horse not found');
    await request(server())
      .patch(`/race-entries/${entry.id}`)
      .send(change)
      .expect(401);

    const unchanged = await request(server())
      .get(`/race-entries/${entry.id}`)
      .set(as(s.token.one))
      .expect(200);
    expect(unchanged.body.raceName).toBe('Locked Stakes');
  });

  it('refuses an edit of a race that has passed, so it cannot be moved to a new day (R7)', async () => {
    const { body: entry } = await add(s.token.one, {
      raceName: 'Passed Stakes',
      raceDate: daysFromToday(30),
    }).expect(201);
    await db
      .update(raceEntries)
      .set({ raceDate: daysFromToday(-1) })
      .where(eq(raceEntries.id, entry.id));

    const res = await edit(
      s.token.one,
      entry.id,
      race({ raceName: 'Passed Stakes', raceDate: daysFromToday(10) }),
    ).expect(409);
    expect(res.body.message).toBe('This race has passed');
    await request(server())
      .delete(`/race-entries/${entry.id}`)
      .set(as(s.token.one))
      .expect(204);
  });

  it('answers "not found" when editing a removed race (decision 2)', async () => {
    const own = {
      horseId: s.horseTwo.id,
      raceName: 'Gone Edit Stakes',
      raceDate: daysFromToday(23),
    };
    const { body: entry } = await add(s.token.two, own).expect(201);
    await request(server())
      .delete(`/race-entries/${entry.id}`)
      .set(as(s.token.two))
      .expect(204);
    const res = await edit(s.token.two, entry.id, race(own)).expect(404);
    expect(res.body.message).toBe('Race not found');
  });

  it('refuses an edit into another of the trainer’s races, but not into the race itself (R7)', async () => {
    const first = {
      horseId: s.horseTwo.id,
      raceName: 'Edit Twin Stakes',
      raceDate: daysFromToday(24),
    };
    const second = { ...first, raceName: 'Edit Other Stakes' };
    await add(s.token.two, first).expect(201);
    const { body: entry } = await add(s.token.two, second).expect(201);

    const clash = await edit(
      s.token.two,
      entry.id,
      race({ ...first, raceName: ' edit TWIN stakes' }),
    ).expect(409);
    expect(clash.body.message).toBe('This race is already added');
    await edit(s.token.two, entry.id, race(second)).expect(200);
  });

  it("still answers 'not found' when editing into a race another trainer's horse already has (R3, R7)", async () => {
    const theirs = {
      raceName: 'Their Edit Stakes',
      raceDate: daysFromToday(25),
    };
    await add(s.token.one, theirs).expect(201);
    const { body: entry } = await add(s.token.two, {
      horseId: s.horseTwo.id,
      raceName: 'Own Edit Stakes',
      raceDate: daysFromToday(25),
    }).expect(201);
    const res = await edit(s.token.two, entry.id, race(theirs)).expect(404);
    expect(res.body.message).toBe('Horse not found');
  });

  it('ignores extra fields on an edit, so a trainer cannot move, re-sign or hide a race through it', async () => {
    const { body: entry } = await add(s.token.one, {
      raceName: 'Extra Fields Stakes',
      raceDate: daysFromToday(26),
    }).expect(201);
    const res = await edit(s.token.one, entry.id, {
      ...race({ raceName: 'Extra Fields Edited', raceDate: daysFromToday(26) }),
      id: '00000000-0000-4000-8000-000000000000',
      trainerId: s.accounts.two.id,
      addedBy: s.accounts.two.id,
      deletedAt: new Date().toISOString(),
    }).expect(200);
    expect(res.body).toMatchObject({
      id: entry.id,
      raceName: 'Extra Fields Edited',
      trainer: { id: s.accounts.one.id },
    });
    const [row] = await db
      .select({
        trainerId: raceEntries.trainerId,
        addedBy: raceEntries.addedBy,
        deletedAt: raceEntries.deletedAt,
      })
      .from(raceEntries)
      .where(eq(raceEntries.id, entry.id));
    expect(row).toEqual({
      trainerId: s.accounts.one.id,
      addedBy: s.accounts.one.id,
      deletedAt: null,
    });
  });

  it('keeps a trainer made an owner from editing their old races (decision 0063)', async () => {
    const own = {
      horseId: s.horseTwo.id,
      raceName: 'Role Change Edit Test',
      raceDate: daysFromToday(27),
    };
    const { body: entry } = await add(s.token.two, own).expect(201);
    // No way in the API changes a role any more; set it in the database, as an old account might hold it.
    const makeRole = (role: 'owner' | 'trainer') =>
      db
        .update(profiles)
        .set({ role })
        .where(eq(profiles.id, s.accounts.two.id));
    await makeRole('owner');
    try {
      await edit(
        s.token.two,
        entry.id,
        race({ ...own, raceName: 'Role Change Edited' }),
      ).expect(403);
    } finally {
      await makeRole('trainer');
    }
  });
});
