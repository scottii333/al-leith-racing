import type { INestApplication } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import {
  horses,
  horseTrainers,
  profiles,
  updates,
} from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
import type { FakeMediaStorage } from './support/fake-media-storage.js';
import { seedStable } from './support/seed.js';
import { updateTools } from './support/update-tools.js';

const VIEW = (key: string) => `https://storage.test/${key}?view`;

// One photo for a horse and one for each member (decision 0089). Each route allows 20 uses a minute, so the counts stay low.
describe('Horse and member photos (e2e, decision 0089)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let storage: FakeMediaStorage;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const tools = updateTools(
    server,
    () => storage,
    () => s,
  );

  const horseLink = (token: string, id: string, body: object = photo()) =>
    request(server())
      .post(`/horses/${id}/photo/upload`)
      .set(as(token))
      .send(body);
  const horseAttach = (token: string, id: string, key: unknown) =>
    request(server()).put(`/horses/${id}/photo`).set(as(token)).send({ key });
  const horseClear = (token: string, id: string) =>
    request(server()).delete(`/horses/${id}/photo`).set(as(token));
  const meLink = (token: string, body: object = photo()) =>
    request(server()).post('/me/photo/upload').set(as(token)).send(body);
  const meAttach = (token: string, key: unknown) =>
    request(server()).put('/me/photo').set(as(token)).send({ key });
  const meClear = (token: string) =>
    request(server()).delete('/me/photo').set(as(token));
  const me = async (token: string) =>
    (await request(server()).get('/me').set(as(token)).expect(200)).body;

  function photo(contentType = 'image/jpeg', bytes = 2000) {
    return { contentType, bytes };
  }
  // Asks for a link, then plays the phone: the file lands in the fake storage.
  const uploadHorse = async (token: string, id: string, bytes = 2000) => {
    const { key } = (
      await horseLink(token, id, photo('image/png', bytes))
        .expect(201)
        .then((res) => res)
    ).body as { key: string };
    storage.files.set(key, { bytes, contentType: 'image/png' });
    return key;
  };
  const uploadMe = async (token: string, contentType = 'image/jpeg') => {
    const { key } = (await meLink(token, photo(contentType)).expect(201))
      .body as { key: string };
    storage.files.set(key, { bytes: 2000, contentType });
    return key;
  };

  beforeAll(async () => {
    ({ app, db, storage } = await createTestApp());
    s = await seedStable(db, 'photos');
  });
  afterAll(async () => {
    await db.delete(updates).where(eq(updates.trainerId, s.accounts.one.id));
    await app.close();
  });

  describe('a horse', () => {
    it('gives the trainer who added it a link inside the horse folder, and nobody else', async () => {
      const res = await horseLink(s.token.one, s.horseOne.id).expect(201);
      expect(res.body.key).toMatch(
        new RegExp(`^horses/${s.horseOne.id}/[0-9a-f-]{36}\\.jpg$`),
      );
      expect(res.body.headers).toEqual({ 'Content-Type': 'image/jpeg' });
      expect(res.body.uploadUrl).toContain(res.body.key);
      expect(res.body.expiresInSeconds).toBe(900);
      // Another trainer cannot see this horse at all, so it is not found for them (R3).
      await horseLink(s.token.two, s.horseOne.id).expect(404);
      await horseLink(s.token.owner, s.horseOne.id).expect(403);
      await horseLink(s.token.admin, s.horseOne.id).expect(403);
      await request(server())
        .post(`/horses/${s.horseOne.id}/photo/upload`)
        .send(photo())
        .expect(401);
      await horseLink(
        s.token.one,
        '00000000-0000-4000-8000-000000000000',
      ).expect(404);
      await horseLink(s.token.one, 'not-an-id').expect(400);
    });

    it('refuses a video, another type, nothing and more than 10 MB', async () => {
      for (const body of [
        photo('video/mp4'),
        photo('image/gif'),
        photo('image/jpeg', 0),
        photo('image/jpeg', 10 * 1024 * 1024 + 1),
        {},
      ])
        await horseLink(s.token.one, s.horseOne.id, body).expect(400);
    });

    it('keeps the photo once it really arrived, and shows it as a link and never as a file name', async () => {
      const key = await uploadHorse(s.token.one, s.horseOne.id);
      const res = await horseAttach(s.token.one, s.horseOne.id, key).expect(
        200,
      );
      expect(res.body).toMatchObject({
        id: s.horseOne.id,
        photoUrl: VIEW(key),
        trainers: [{ id: s.accounts.one.id, photoUrl: null }],
      });
      expect(res.body).not.toHaveProperty('photoKey');
      const [row] = await db
        .select({ photoKey: horses.photoKey })
        .from(horses)
        .where(eq(horses.id, s.horseOne.id));
      expect(row!.photoKey).toBe(key);

      const read = async (path: string, token: string) =>
        (await request(server()).get(path).set(as(token)).expect(200)).body;
      for (const token of [s.token.one, s.token.owner, s.token.admin]) {
        const one = await read(`/horses/${s.horseOne.slug}`, token);
        expect(one.photoUrl).toBe(VIEW(key));
        expect(one).not.toHaveProperty('photoKey');
        const list = await read('/horses', token);
        const mine = list.items.find(
          (h: { id: string }) => h.id === s.horseOne.id,
        );
        expect(mine.photoUrl).toBe(VIEW(key));
        expect(mine).not.toHaveProperty('photoKey');
        const other = list.items.find(
          (h: { id: string }) => h.id === s.horseTwo.id,
        );
        if (other) expect(other.photoUrl).toBeNull();
      }
      // The patch answer carries it too, and an edit leaves the photo as it was.
      const edited = await request(server())
        .patch(`/horses/${s.horseOne.id}`)
        .set(as(s.token.one))
        .send({ name: s.horseOne.name })
        .expect(200);
      expect(edited.body.photoUrl).toBe(VIEW(key));
    });

    it('replaces the photo, leaving the old file in storage for the nightly clean-up (decision 0122)', async () => {
      const [before] = await db
        .select({ photoKey: horses.photoKey })
        .from(horses)
        .where(eq(horses.id, s.horseOne.id));
      const next = await uploadHorse(s.token.one, s.horseOne.id, 3000);
      const res = await horseAttach(s.token.one, s.horseOne.id, next).expect(
        200,
      );
      expect(res.body.photoUrl).toBe(VIEW(next));
      expect(storage.files.has(before!.photoKey!)).toBe(true);
    });

    it('refuses a file that is not in this horse folder, did not arrive, or is the wrong type or too large', async () => {
      const mine = await uploadHorse(s.token.one, s.horseOne.id);
      const otherHorse = await uploadHorse(s.token.two, s.horseTwo.id);
      const memberPhoto = await uploadMe(s.token.one);
      const fileName = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
      const keys = {
        // Even trainer one's own other folders do not count.
        otherHorse,
        memberPhoto,
        update: `updates/${s.accounts.one.id}/${fileName}.jpg`,
        neverUploaded: `horses/${s.horseOne.id}/${fileName}.jpg`,
        video: `horses/${s.horseOne.id}/${fileName}.mp4`,
        trick: `horses/${s.horseOne.id}/../${s.horseTwo.id}/${fileName}.jpg`,
      };
      for (const key of Object.values(keys))
        await horseAttach(s.token.one, s.horseOne.id, key).expect(400);
      for (const key of [undefined, null, 5, '', 'x'])
        await horseAttach(s.token.one, s.horseOne.id, key).expect(400);

      const wrongType = `horses/${s.horseOne.id}/${fileName}.png`;
      storage.files.set(wrongType, { bytes: 100, contentType: 'image/jpeg' });
      const tooBig = `horses/${s.horseOne.id}/1${fileName.slice(1)}.png`;
      storage.files.set(tooBig, {
        bytes: 10 * 1024 * 1024 + 1,
        contentType: 'image/png',
      });
      const empty = `horses/${s.horseOne.id}/2${fileName.slice(1)}.png`;
      storage.files.set(empty, { bytes: 0, contentType: 'image/png' });
      const disguised = `horses/${s.horseOne.id}/3${fileName.slice(1)}.png`;
      storage.files.set(disguised, {
        bytes: 100,
        contentType: 'image/png',
        firstBytes: Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]),
      });
      for (const key of [wrongType, tooBig, empty, disguised])
        await horseAttach(s.token.one, s.horseOne.id, key).expect(400);

      // Another trainer's horse is not found, and a good file of this horse never lands on it.
      await horseAttach(s.token.two, s.horseOne.id, mine).expect(404);
      await horseAttach(s.token.owner, s.horseOne.id, mine).expect(403);
      await horseAttach(s.token.admin, s.horseOne.id, mine).expect(403);
      await horseAttach(s.token.one, s.horseTwo.id, mine).expect(404);
      const [row] = await db
        .select({ photoKey: horses.photoKey })
        .from(horses)
        .where(eq(horses.id, s.horseOne.id));
      expect(row!.photoKey).not.toBe(mine);
    });

    it('lets only the trainer who added the horse change the photo when two trainers share it', async () => {
      await db
        .insert(horseTrainers)
        .values({ horseId: s.horseOne.id, trainerId: s.accounts.two.id });
      const key = await uploadHorse(s.token.one, s.horseOne.id);
      await horseLink(s.token.two, s.horseOne.id).expect(403);
      await horseAttach(s.token.two, s.horseOne.id, key).expect(403);
      await horseClear(s.token.two, s.horseOne.id).expect(403);
      // The shared horse shows both trainers, and the second trainer can see the photo.
      const seen = await request(server())
        .get(`/horses/${s.horseOne.slug}`)
        .set(as(s.token.two))
        .expect(200);
      expect(seen.body.photoUrl).not.toBeNull();
      await db
        .delete(horseTrainers)
        .where(eq(horseTrainers.trainerId, s.accounts.two.id));
      await db.insert(horseTrainers).values({
        horseId: s.horseTwo.id,
        trainerId: s.accounts.two.id,
      });
    });

    it('takes the photo away, answering 204, and refuses the same to others', async () => {
      await horseClear(s.token.owner, s.horseOne.id).expect(403);
      await horseClear(s.token.admin, s.horseOne.id).expect(403);
      await horseClear(s.token.two, s.horseOne.id).expect(404);
      await horseClear(s.token.one, s.horseOne.id).expect(204);
      const one = await request(server())
        .get(`/horses/${s.horseOne.slug}`)
        .set(as(s.token.one))
        .expect(200);
      expect(one.body.photoUrl).toBeNull();
      await horseClear(s.token.one, s.horseOne.id).expect(204);
    });

    it('treats a removed horse as not found for its photo', async () => {
      const key = await uploadHorse(s.token.two, s.horseTwo.id);
      await db
        .update(horses)
        .set({ deletedAt: new Date() })
        .where(eq(horses.id, s.horseTwo.id));
      await horseAttach(s.token.two, s.horseTwo.id, key).expect(404);
      await horseLink(s.token.two, s.horseTwo.id).expect(404);
      await horseClear(s.token.two, s.horseTwo.id).expect(404);
      await db
        .update(horses)
        .set({ deletedAt: null })
        .where(eq(horses.id, s.horseTwo.id));
    });

    it('asks a trainer who has not agreed to the community rules to agree first', async () => {
      const late = await seedStable(db, 'photos-late', { rulesAgreed: false });
      const blocked = await horseLink(late.token.one, late.horseOne.id).expect(
        403,
      );
      expect(blocked.body.errorCode).toBe('community_rules_not_agreed');
      await horseAttach(
        late.token.one,
        late.horseOne.id,
        `horses/${late.horseOne.id}/0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d.jpg`,
      ).expect(403);
      await meLink(late.token.owner).expect(403);
    });
  });

  describe('a member', () => {
    it('lets every role set, replace and take away their own photo, shown on GET /me as a link', async () => {
      for (const [token, account] of [
        [s.token.one, s.accounts.one],
        [s.token.owner, s.accounts.owner],
        [s.token.admin, s.accounts.admin],
      ] as const) {
        expect((await me(token)).photoUrl).toBeNull();
        const link = await meLink(token).expect(201);
        expect(link.body.key).toMatch(
          new RegExp(`^profiles/${account.id}/[0-9a-f-]{36}\\.jpg$`),
        );
        const key = await uploadMe(token);
        const res = await meAttach(token, key).expect(200);
        expect(res.body).toMatchObject({ id: account.id, photoUrl: VIEW(key) });
        expect(res.body).not.toHaveProperty('photoKey');
        expect(await me(token)).toMatchObject({ photoUrl: VIEW(key) });

        const next = await uploadMe(token, 'image/png');
        expect((await meAttach(token, next).expect(200)).body.photoUrl).toBe(
          VIEW(next),
        );
        expect(storage.files.has(key)).toBe(true);

        await meClear(token).expect(204);
        expect((await me(token)).photoUrl).toBeNull();
      }
    });

    it('refuses a file of another member or a horse, a video, one that did not arrive and bad input, changing nothing', async () => {
      const other = await uploadMe(s.token.owner);
      const horseFile = await uploadHorse(s.token.one, s.horseOne.id);
      const fileName = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
      for (const key of [
        other,
        horseFile,
        `profiles/${s.accounts.one.id}/${fileName}.jpg`,
        `profiles/${s.accounts.one.id}/${fileName}.mp4`,
        `updates/${s.accounts.one.id}/${fileName}.jpg`,
        undefined,
        '',
        7,
      ])
        await meAttach(s.token.one, key).expect(400);
      await meLink(s.token.one, photo('video/mp4')).expect(400);
      await meLink(
        s.token.one,
        photo('image/jpeg', 10 * 1024 * 1024 + 1),
      ).expect(400);
      expect((await me(s.token.one)).photoUrl).toBeNull();
    });

    it('needs a signed-in member and ignores any id or key field the app adds', async () => {
      await request(server())
        .post('/me/photo/upload')
        .send(photo())
        .expect(401);
      await request(server()).put('/me/photo').send({ key: 'x' }).expect(401);
      await request(server()).delete('/me/photo').expect(401);
      await meLink(s.token.removed).expect(401);
      // A member who is not a trainer, owner or admin has no area to change a photo in.
      await meLink(s.token.user).expect(401);

      const key = await uploadMe(s.token.one);
      await request(server())
        .put('/me/photo')
        .set(as(s.token.one))
        .send({ key, id: s.accounts.owner.id, photoKey: 'profiles/x/y.jpg' })
        .expect(200);
      const [owner] = await db
        .select({ photoKey: profiles.photoKey })
        .from(profiles)
        .where(eq(profiles.id, s.accounts.owner.id));
      expect(owner!.photoKey).toBeNull();
      await meClear(s.token.one).expect(204);
    });

    it('shows each person photo wherever the people show: the feed, comments, likes, "Seen by", horse trainers and the admin lists', async () => {
      const one = await uploadMe(s.token.one);
      const owner = await uploadMe(s.token.owner);
      await meAttach(s.token.one, one).expect(200);
      await meAttach(s.token.owner, owner).expect(200);
      const posted = await tools.post(1);
      const updateId = posted.id;
      const asJson = async (path: string, token: string) =>
        (await request(server()).get(path).set(as(token)).expect(200)).body;

      const feed = await asJson('/updates', s.token.owner);
      expect(
        feed.items.find((u: { id: string }) => u.id === updateId).trainer,
      ).toEqual({
        id: s.accounts.one.id,
        fullName: s.accounts.one.fullName,
        photoUrl: VIEW(one),
      });
      expect(
        (await asJson(`/updates/${updateId}`, s.token.one)).trainer,
      ).toMatchObject({ photoUrl: VIEW(one) });

      const comment = await request(server())
        .post(`/updates/${updateId}/comments`)
        .set(as(s.token.owner))
        .send({ body: 'Looks well' })
        .expect(201);
      expect(comment.body.author.photoUrl).toBe(VIEW(owner));
      const listed = await asJson(`/updates/${updateId}/comments`, s.token.one);
      expect(listed.items[0].author).toEqual({
        id: s.accounts.owner.id,
        fullName: s.accounts.owner.fullName,
        role: 'owner',
        photoUrl: VIEW(owner),
      });
      // A person without a photo has a null link, never a missing field.
      const bare = await request(server())
        .post(`/updates/${updateId}/comments`)
        .set(as(s.token.admin))
        .send({ body: 'Fine' })
        .expect(201);
      expect(bare.body.author.photoUrl).toBeNull();

      await request(server())
        .put(`/updates/${updateId}/like`)
        .set(as(s.token.owner))
        .expect(204);
      const likers = await asJson(`/updates/${updateId}/likes`, s.token.one);
      expect(likers.items[0]).toMatchObject({
        id: s.accounts.owner.id,
        photoUrl: VIEW(owner),
      });
      expect(likers.items[0]).not.toHaveProperty('photoKey');

      await request(server())
        .post(`/updates/${updateId}/views`)
        .set(as(s.token.owner))
        .expect(204);
      const viewers = await asJson(`/updates/${updateId}/views`, s.token.one);
      expect(viewers.items[0]).toMatchObject({ photoUrl: VIEW(owner) });
      expect(viewers.items[0]).not.toHaveProperty('photoKey');

      const horse = await asJson(`/horses/${s.horseOne.slug}`, s.token.owner);
      expect(horse.trainers[0]).toEqual({
        id: s.accounts.one.id,
        fullName: s.accounts.one.fullName,
        photoUrl: VIEW(one),
      });

      // The page right after "Photos admin": people of other test files can fill the first page.
      const members = await asJson(
        `/members?after=${s.accounts.admin.id}`,
        s.token.admin,
      );
      const row = members.items.find(
        (m: { id: string }) => m.id === s.accounts.owner.id,
      );
      expect(row.photoUrl).toBe(VIEW(owner));
      expect(row).not.toHaveProperty('photoKey');
      expect(
        (await asJson(`/members/${s.accounts.one.id}`, s.token.admin)).photoUrl,
      ).toBe(VIEW(one));
      const trainers = await asJson('/trainer-accounts', s.token.owner);
      expect(
        trainers.items.find((t: { id: string }) => t.id === s.accounts.one.id)
          .photoUrl,
      ).toBe(VIEW(one));
      expect(trainers.items.every((t: object) => !('photoKey' in t))).toBe(
        true,
      );
    });

    it('limits asking for a photo link to 20 a minute for one member', async () => {
      const statuses: number[] = [];
      for (let n = 1; n <= 22; n += 1)
        statuses.push((await meLink(s.token.admin)).status);
      expect(
        statuses.filter((status) => status === 201).length,
      ).toBeLessThanOrEqual(20);
      expect(statuses.at(-1)).toBe(429);
    });
  });
});
