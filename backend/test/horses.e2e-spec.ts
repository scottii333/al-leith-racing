import type { INestApplication } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { uaeYear } from '../src/common/uae-date.js';
import type { Database } from '../src/database/database.js';
import {
  horses,
  horseTrainers,
  horseWins,
  notifications,
  profiles,
} from '../src/database/schema/index.js';
import { daysFromToday } from './support/dates.js';
import { as, createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

describe('Horses (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const add = (token: string, body: Record<string, unknown>) =>
    request(server()).post('/horses').set(as(token)).send(body).expect(201);
  const edit = (token: string, id: string, body: Record<string, unknown>) =>
    request(server()).patch(`/horses/${id}`).set(as(token)).send(body);

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'horses');
  });
  afterAll(() => app.close());

  it('shows a trainer only their own horses, and owners every horse (R3)', async () => {
    const own = await request(server())
      .get('/horses')
      .set(as(s.token.one))
      .expect(200);
    expect(own.body.items.map((h: { id: string }) => h.id)).toEqual([
      s.horseOne.id,
    ]);

    const all = await request(server())
      .get('/horses')
      .set(as(s.token.owner))
      .expect(200);
    const ids = all.body.items.map((h: { id: string }) => h.id);
    expect(ids).toEqual(expect.arrayContaining([s.horseOne.id, s.horseTwo.id]));
    const one = all.body.items.find(
      (h: { id: string }) => h.id === s.horseOne.id,
    );
    expect(one.trainers).toEqual([
      {
        id: s.accounts.one.id,
        fullName: 'Horses Trainer One',
        photoUrl: null,
      },
    ]);
  });

  it("answers 'not found' for another trainer's horse", async () => {
    await request(server())
      .get(`/horses/${s.horseTwo.slug}`)
      .set(as(s.token.one))
      .expect(404);
    await request(server())
      .get(`/horses/${s.horseTwo.slug}`)
      .set(as(s.token.owner))
      .expect(200);
  });

  it('lets a trainer add a horse, tidied and linked to them (R9)', async () => {
    const res = await request(server())
      .post('/horses')
      .set(as(s.token.one))
      .send({
        name: '  Silver   Arrow ',
        sex: 'filly',
        foaledYear: uaeYear() - 3,
      })
      .expect(201);
    expect(res.body).toMatchObject({
      slug: 'silver-arrow',
      name: 'Silver Arrow',
      sex: 'filly',
      trainers: [{ id: s.accounts.one.id }],
    });
    // Account deletion erases every update on a horse the member added, which is only safe while no other trainer can train it (decision 0097).
    const trainers = await db
      .select({ trainerId: horseTrainers.trainerId })
      .from(horseTrainers)
      .where(eq(horseTrainers.horseId, res.body.id));
    const [row] = await db
      .select({ addedBy: horses.addedBy })
      .from(horses)
      .where(eq(horses.id, res.body.id));
    expect(trainers).toEqual([{ trainerId: s.accounts.one.id }]);
    expect(row!.addedBy).toBe(s.accounts.one.id);
  });

  it('refuses a name already in the stable, whatever the capitals (R9)', () =>
    request(server())
      .post('/horses')
      .set(as(s.token.two))
      .send({ name: 'SILVER ARROW' })
      .expect(409));

  it('refuses a name with numbers and a year foaled that is not real (R9)', async () => {
    await request(server())
      .post('/horses')
      .set(as(s.token.one))
      .send({ name: 'Horse 7' })
      .expect(400);
    await request(server())
      .post('/horses')
      .set(as(s.token.one))
      .send({ name: 'Old Timer', foaledYear: 1950 })
      .expect(400);
  });

  it('refuses owners and the admin adding horses', async () => {
    await request(server())
      .post('/horses')
      .set(as(s.token.owner))
      .send({ name: 'Owner Horse' })
      .expect(403);
    await request(server())
      .post('/horses')
      .set(as(s.token.admin))
      .send({ name: 'Admin Horse' })
      .expect(403);
  });

  it('says who added each horse, so the app shows the edit menu only to them (issue #285)', async () => {
    const all = await request(server())
      .get('/horses')
      .set(as(s.token.owner))
      .expect(200);
    const addedBy = (id: string) =>
      all.body.items.find((h: { id: string }) => h.id === id).addedBy;
    expect(addedBy(s.horseOne.id)).toBe(s.accounts.one.id);
    expect(addedBy(s.horseTwo.id)).toBe(s.accounts.two.id);

    const one = await request(server())
      .get(`/horses/${s.horseOne.slug}`)
      .set(as(s.token.one))
      .expect(200);
    expect(one.body.addedBy).toBe(s.accounts.one.id);
  });

  it('lets a trainer edit their own horse, with a new link for a new name and no notification (issue #285)', async () => {
    const { body: horse } = await add(s.token.one, {
      name: 'Edit Me',
      bredIn: 'FR',
      sex: 'colt',
      foaledYear: uaeYear() - 4,
    });
    const told = () =>
      db
        .select({ id: notifications.id })
        .from(notifications)
        .where(eq(notifications.horseId, horse.id));
    const toldBefore = (await told()).length;

    const edited = await edit(s.token.one, horse.id, {
      name: '  Edited   Horse ',
      bredIn: 'GB',
      sex: 'gelding',
      foaledYear: uaeYear() - 5,
    }).expect(200);
    const expected = {
      id: horse.id,
      slug: 'edited-horse',
      name: 'Edited Horse',
      bredIn: 'GB',
      sex: 'gelding',
      foaledYear: uaeYear() - 5,
      breed: null,
      colour: null,
      sire: null,
      dam: null,
      addedBy: s.accounts.one.id,
      photoUrl: null,
      trainers: [
        {
          id: s.accounts.one.id,
          fullName: 'Horses Trainer One',
          photoUrl: null,
        },
      ],
    };
    expect(edited.body).toEqual(expected);
    const read = await request(server())
      .get('/horses/edited-horse')
      .set(as(s.token.one))
      .expect(200);
    expect(read.body).toEqual(expected);
    await request(server())
      .get('/horses/edit-me')
      .set(as(s.token.one))
      .expect(404);
    expect(await told()).toHaveLength(toldBefore);

    // The app sends the whole horse, so a detail left out is cleared.
    const cleared = await edit(s.token.one, horse.id, {
      name: 'Edited Horse',
    }).expect(200);
    expect(cleared.body).toMatchObject({
      slug: 'edited-horse',
      bredIn: null,
      sex: null,
      foaledYear: null,
    });
  });

  it("lets a trainer change only the capitals of their own horse's name (R9)", async () => {
    const { body: horse } = await add(s.token.one, { name: 'Capital Idea' });
    const res = await edit(s.token.one, horse.id, {
      name: 'CAPITAL idea',
    }).expect(200);
    expect(res.body).toMatchObject({
      name: 'CAPITAL idea',
      slug: 'capital-idea',
    });
  });

  it('refuses a name or link another horse already has, whatever the capitals (R9)', async () => {
    const { body: horse } = await add(s.token.one, { name: 'Twin Rename' });
    // Another trainer's horse too: the name is unique in the whole stable.
    const clash = await edit(s.token.one, horse.id, {
      name: 'horses MOON',
    }).expect(409);
    expect(clash.body.message).toBe('This horse is already in the stable');
    // A different name that makes the same link as another horse.
    await edit(s.token.one, horse.id, { name: 'Horses-Star' }).expect(409);

    const unchanged = await request(server())
      .get('/horses/twin-rename')
      .set(as(s.token.one))
      .expect(200);
    expect(unchanged.body.name).toBe('Twin Rename');
  });

  it('refuses an edit from anyone but the trainer who added the horse, and a wrong id or body (R3, R9)', async () => {
    const { body: horse } = await add(s.token.one, { name: 'Locked Horse' });
    const change = { name: 'Changed Horse' };

    const otherTrainer = await edit(s.token.two, horse.id, change).expect(404);
    expect(otherTrainer.body.message).toBe('Horse not found');
    await edit(
      s.token.one,
      '00000000-0000-4000-8000-000000000000',
      change,
    ).expect(404);
    await edit(s.token.owner, horse.id, change).expect(403);
    await edit(s.token.admin, horse.id, change).expect(403);

    await edit(s.token.one, 'not-a-horse', change).expect(400);
    await edit(s.token.one, horse.id, {}).expect(400);
    await edit(s.token.one, horse.id, { name: 'Horse 7' }).expect(400);
    await edit(s.token.one, horse.id, {
      name: 'Changed Horse',
      foaledYear: 1950,
    }).expect(400);
    await edit(s.token.one, horse.id, {
      name: 'Changed Horse',
      sex: 'unicorn',
    }).expect(400);
    await request(server())
      .patch(`/horses/${horse.id}`)
      .send(change)
      .expect(401);

    const unchanged = await request(server())
      .get('/horses/locked-horse')
      .set(as(s.token.owner))
      .expect(200);
    expect(unchanged.body.name).toBe('Locked Horse');
  });

  it('refuses an edit from a second trainer of the horse, who did not add it (issue #285)', async () => {
    const { body: horse } = await add(s.token.one, { name: 'Shared Horse' });
    await db
      .insert(horseTrainers)
      .values({ horseId: horse.id, trainerId: s.accounts.two.id });
    await edit(s.token.two, horse.id, { name: 'Taken Over' }).expect(403);
  });

  it('ignores extra fields on an edit, so a trainer cannot hand over, re-link or re-picture a horse through it', async () => {
    const { body: horse } = await add(s.token.one, { name: 'Extra Fields' });
    const res = await edit(s.token.one, horse.id, {
      name: 'Extra Fields Edited',
      id: '00000000-0000-4000-8000-000000000000',
      slug: 'something-else',
      addedBy: s.accounts.two.id,
      deletedAt: '2020-01-01T00:00:00Z',
      photoKey: 'someone/else.jpg',
      trainers: [{ id: s.accounts.two.id }],
    }).expect(200);
    expect(res.body).toMatchObject({
      id: horse.id,
      slug: 'extra-fields-edited',
      addedBy: s.accounts.one.id,
      trainers: [{ id: s.accounts.one.id }],
    });
    const [row] = await db
      .select({
        addedBy: horses.addedBy,
        photoKey: horses.photoKey,
        deletedAt: horses.deletedAt,
      })
      .from(horses)
      .where(eq(horses.id, horse.id));
    expect(row).toEqual({
      addedBy: s.accounts.one.id,
      photoKey: null,
      deletedAt: null,
    });
  });

  it('keeps a trainer made an owner from editing the horses they added (decision 0063)', async () => {
    // No way in the API changes a role any more; set it in the database, as an old account might hold it.
    const makeRole = (role: 'owner' | 'trainer') =>
      db
        .update(profiles)
        .set({ role })
        .where(eq(profiles.id, s.accounts.two.id));
    await makeRole('owner');
    try {
      await edit(s.token.two, s.horseTwo.id, { name: 'Role Change' }).expect(
        403,
      );
    } finally {
      await makeRole('trainer');
    }
  });

  describe('a horse with wins (decision 0077)', () => {
    // The trainer's own record of a win (decision 0088); public wins point at public horses and do not count.
    const addWin = (horseId: string, race: string, deletedAt?: Date) =>
      db.insert(horseWins).values({
        horseId,
        addedBy: s.accounts.one.id,
        raceName: race,
        racecourse: 'Meydan',
        country: 'AE',
        raceDate: daysFromToday(-10),
        deletedAt,
      });

    it('refuses a new name, even in other capitals only, and changes nothing', async () => {
      const { body: horse } = await add(s.token.one, {
        name: 'Proven Winner',
        sex: 'colt',
      });
      await addWin(horse.id, 'Proven Stakes');

      const res = await edit(s.token.one, horse.id, {
        name: 'Renamed Winner',
        sex: 'colt',
      }).expect(409);
      expect(res.body.message).toBe(
        'This horse has wins, so only the system admin can change its name',
      );
      await edit(s.token.one, horse.id, {
        name: 'PROVEN winner',
        sex: 'colt',
      }).expect(409);

      const [row] = await db
        .select({ name: horses.name, slug: horses.slug, sex: horses.sex })
        .from(horses)
        .where(eq(horses.id, horse.id));
      expect(row).toEqual({
        name: 'Proven Winner',
        slug: 'proven-winner',
        sex: 'colt',
      });
    });

    // A hidden win can be brought back by the admin, so it must keep its horse's name too.
    it('refuses a new name when the only win is hidden', async () => {
      const { body: horse } = await add(s.token.one, { name: 'Hidden Winner' });
      await addWin(horse.id, 'Hidden Stakes', new Date());

      const res = await edit(s.token.one, horse.id, {
        name: 'Unhidden Winner',
      }).expect(409);
      expect(res.body.message).toBe(
        'This horse has wins, so only the system admin can change its name',
      );
      const [row] = await db
        .select({ name: horses.name, slug: horses.slug })
        .from(horses)
        .where(eq(horses.id, horse.id));
      expect(row).toEqual({ name: 'Hidden Winner', slug: 'hidden-winner' });
    });

    it('still lets the trainer change its other details', async () => {
      const { body: horse } = await add(s.token.one, { name: 'Detail Winner' });
      await addWin(horse.id, 'Detail Stakes');

      const res = await edit(s.token.one, horse.id, {
        name: 'Detail Winner',
        bredIn: 'IRE',
        sex: 'filly',
        foaledYear: uaeYear() - 3,
      }).expect(200);
      expect(res.body).toMatchObject({
        name: 'Detail Winner',
        slug: 'detail-winner',
        bredIn: 'IRE',
        sex: 'filly',
        foaledYear: uaeYear() - 3,
      });
    });

    it('still lets a horse without wins be renamed', async () => {
      const { body: horse } = await add(s.token.one, { name: 'No Wins Yet' });
      const res = await edit(s.token.one, horse.id, {
        name: 'Still No Wins',
      }).expect(200);
      expect(res.body).toMatchObject({
        name: 'Still No Wins',
        slug: 'still-no-wins',
      });
    });
  });
});
