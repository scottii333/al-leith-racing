import type { INestApplication } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import { updateMedia, updates } from '../src/database/schema/index.js';
import { mediaKeyPrefix } from '../src/updates/media-rules.js';
import { as, createTestApp } from './support/test-app.js';
import type { FakeMediaStorage } from './support/fake-media-storage.js';
import { seedStable } from './support/seed.js';

describe('Posting an update (e2e, R4, decision 0085)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let storage: FakeMediaStorage;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();

  const link = (token: string, contentType: string, bytes: number) =>
    request(server())
      .post('/updates/uploads')
      .set(as(token))
      .send({ contentType, bytes });
  const post = (token: string, body: object) =>
    request(server()).post('/updates').set(as(token)).send(body);
  // Asks for a link, then plays the phone: the file lands in the fake storage.
  const upload = async (
    contentType = 'image/jpeg',
    bytes = 1000,
    token = s.token.one,
  ) => {
    const { key } = (await link(token, contentType, bytes).expect(201))
      .body as { key: string };
    storage.files.set(key, { bytes, contentType });
    return key;
  };

  beforeAll(async () => {
    ({ app, db, storage } = await createTestApp());
    s = await seedStable(db, 'posting');
  });
  afterAll(async () => {
    await db.delete(updates).where(eq(updates.trainerId, s.accounts.one.id));
    await db.delete(updates).where(eq(updates.trainerId, s.accounts.two.id));
    await app.close();
  });

  it('gives a trainer a link under their own folder and refuses everyone else', async () => {
    const res = await link(s.token.one, 'video/mp4', 5_000_000).expect(201);
    expect(res.body.key).toMatch(
      new RegExp(`^${mediaKeyPrefix(s.accounts.one.id)}[0-9a-f-]{36}\\.mp4$`),
    );
    expect(res.body.headers).toEqual({ 'Content-Type': 'video/mp4' });
    expect(res.body.uploadUrl).toContain(res.body.key);
    for (const token of [s.token.owner, s.token.admin])
      await link(token, 'image/jpeg', 1000).expect(403);
    await request(server())
      .post('/updates/uploads')
      .send({ contentType: 'image/jpeg', bytes: 1000 })
      .expect(401);
  });

  it('refuses a type that is not allowed and a size over the limit', async () => {
    await link(s.token.one, 'image/gif', 1000).expect(400);
    await link(s.token.one, 'image/jpeg', 10 * 1024 * 1024 + 1).expect(400);
    await link(s.token.one, 'video/mp4', 100 * 1024 * 1024 + 1).expect(400);
    await link(s.token.one, 'video/mp4', 0).expect(400);
  });

  it('posts a photo and a video with a horse, a feeling and trimmed words', async () => {
    const photo = await upload('image/jpeg');
    const video = await upload('video/mp4', 4_000_000);
    const res = await post(s.token.one, {
      horseId: s.horseOne.id,
      feeling: 'proud',
      description: '  Morning gallop  ',
      media: [{ key: photo }, { key: video, seconds: 14 }],
    }).expect(201);
    expect(res.body).toMatchObject({
      description: 'Morning gallop',
      feeling: 'proud',
      horse: { id: s.horseOne.id },
      trainer: { id: s.accounts.one.id },
    });
    expect(res.body.media.map((m: { kind: string }) => m.kind)).toEqual([
      'photo',
      'video',
    ]);
    expect(res.body.media[0].url).toContain(photo);
    expect(res.body).not.toHaveProperty('videos');
    const saved = await db
      .select()
      .from(updateMedia)
      .where(eq(updateMedia.updateId, res.body.id));
    expect(saved.map((m) => m.position)).toEqual([1, 2]);
    expect(saved.every((m) => m.status === 'ready')).toBe(true);
  });

  it('posts with no horse and no words', async () => {
    const photo = await upload();
    const res = await post(s.token.one, { media: [{ key: photo }] }).expect(
      201,
    );
    expect(res.body).toMatchObject({
      horse: null,
      description: null,
      feeling: null,
    });
    const seen = await request(server())
      .get(`/updates/${res.body.id}`)
      .set(as(s.token.owner))
      .expect(200);
    expect(seen.body.horse).toBeNull();
  });

  it('refuses owners, a missing file, and more than five files', async () => {
    const photo = await upload();
    await post(s.token.owner, { media: [{ key: photo }] }).expect(403);
    await post(s.token.one, { media: [] }).expect(400);
    const six = await Promise.all([...Array(6)].map(() => upload()));
    await post(s.token.one, { media: six.map((key) => ({ key })) }).expect(400);
  });

  it('refuses a file that never arrived, is another trainer’s, repeated, or the wrong size or type', async () => {
    const { key } = (await link(s.token.one, 'image/jpeg', 1000).expect(201))
      .body as { key: string };
    await post(s.token.one, { media: [{ key }] }).expect(400);

    const theirs = await upload('image/jpeg', 1000, s.token.two);
    await post(s.token.one, { media: [{ key: theirs }] }).expect(400);

    const mine = await upload();
    await post(s.token.one, { media: [{ key: mine }, { key: mine }] }).expect(
      400,
    );
    await post(s.token.one, { media: [{ key: 'updates/other/x.jpg' }] }).expect(
      400,
    );

    const big = await upload('image/jpeg', 1000);
    storage.files.set(big, {
      bytes: 11 * 1024 * 1024,
      contentType: 'image/jpeg',
    });
    await post(s.token.one, { media: [{ key: big }] }).expect(400);
    const swapped = await upload('image/jpeg', 1000);
    storage.files.set(swapped, { bytes: 1000, contentType: 'video/mp4' });
    await post(s.token.one, { media: [{ key: swapped }] }).expect(400);
  });

  it('refuses a file that another update already uses', async () => {
    const photo = await upload();
    await post(s.token.one, { media: [{ key: photo }] }).expect(201);
    await post(s.token.one, { media: [{ key: photo }] }).expect(400);
  });

  it('refuses a horse that is not theirs, a long text and an unknown feeling', async () => {
    const photo = await upload();
    const media = [{ key: photo }];
    await post(s.token.one, { media, horseId: s.horseTwo.id }).expect(400);
    await post(s.token.one, { media, description: 'x'.repeat(2201) }).expect(
      400,
    );
    await post(s.token.one, { media, feeling: 'angry' }).expect(400);
    const ok = await post(s.token.one, {
      media,
      description: 'x'.repeat(2200),
    }).expect(201);
    expect(ok.body.description).toHaveLength(2200);
  });

  it('turns a blank description into none', async () => {
    const photo = await upload();
    const res = await post(s.token.one, {
      media: [{ key: photo }],
      description: '   ',
    }).expect(201);
    expect(res.body.description).toBeNull();
  });

  it('saves a post sent twice with the same client id once, and keeps working without one', async () => {
    const clientId = '0193b6a2-7c1e-7d3a-9f00-1a2b3c4d5e6f';
    const photo = await upload();
    const first = await post(s.token.one, {
      clientId,
      media: [{ key: photo }],
    }).expect(201);
    const again = await post(s.token.one, {
      clientId,
      media: [{ key: photo }],
    }).expect(201);
    expect(again.body.id).toBe(first.body.id);
    const saved = await db
      .select({ id: updates.id })
      .from(updates)
      .where(eq(updates.clientId, clientId));
    expect(saved).toHaveLength(1);
    await post(s.token.one, {
      clientId: 'not-a-uuid',
      media: [{ key: photo }],
    }).expect(400);
  });

  // The other trainer posts here, since the first one is at the 20 posts a minute by now.
  it('refuses words with a blocked word, and the same file can then be posted with other words (decision 0116)', async () => {
    const media = [{ key: await upload('image/jpeg', 1000, s.token.two) }];
    const refused = await post(s.token.two, {
      media,
      description: 'What a shitty morning',
    }).expect(400);
    expect(refused.body).toEqual({
      statusCode: 400,
      error: 'Bad Request',
      message: 'Some words are not allowed. Change them and try again.',
      errorCode: 'words_not_allowed',
      fields: ['description'],
    });
    const mine = () =>
      db
        .select({ description: updates.description })
        .from(updates)
        .where(eq(updates.trainerId, s.accounts.two.id));
    expect(await mine()).toEqual([]);
    await post(s.token.two, {
      media,
      description: 'The colt and the filly at Ascot',
    }).expect(201);
    expect(await mine()).toEqual([
      { description: 'The colt and the filly at Ascot' },
    ]);
  });

  it('asks a trainer who has not agreed to the community rules to do so first', async () => {
    const other = await seedStable(db, 'postingrules', { rulesAgreed: false });
    await link(other.token.one, 'image/jpeg', 1000).expect(403);
    const res = await post(other.token.one, {
      media: [{ key: 'x' }],
    }).expect(403);
    expect(res.body.errorCode).toBe('community_rules_not_agreed');
  });
});
