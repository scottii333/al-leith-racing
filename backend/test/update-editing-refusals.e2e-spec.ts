import type { INestApplication } from '@nestjs/common';
import { eq, inArray } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import { updateMedia, updates } from '../src/database/schema/index.js';
import { mediaKeyPrefix } from '../src/updates/media-rules.js';
import { as, createTestApp } from './support/test-app.js';
import type { FakeMediaStorage } from './support/fake-media-storage.js';
import { seedStable } from './support/seed.js';
import { updateTools, type MediaFile as File } from './support/update-tools.js';

describe('Editing an update: who may and what is refused (e2e, decision 0085)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let storage: FakeMediaStorage;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const { upload, post, patch, keep } = updateTools(
    server,
    () => storage,
    () => s,
  );
  const whole = { horseId: null, feeling: null, description: null };
  const stored = (id: string) =>
    db
      .select()
      .from(updateMedia)
      .where(eq(updateMedia.updateId, id))
      .orderBy(updateMedia.position);

  beforeAll(async () => {
    ({ app, db, storage } = await createTestApp());
    s = await seedStable(db, 'editrefuse');
  });
  afterAll(async () => {
    await db.delete(updates).where(eq(updates.trainerId, s.accounts.one.id));
    await db.delete(updates).where(eq(updates.trainerId, s.accounts.two.id));
    await app.close();
  });

  it('refuses owners and the admin with 403, and others with 404', async () => {
    const made = await post(1);
    const body = { ...whole, media: keep(made.media) };
    for (const token of [s.token.owner, s.token.admin])
      await patch(made.id, body, token).expect(403);
    await patch(made.id, body, s.token.two).expect(404);
    await request(server()).patch(`/updates/${made.id}`).send(body).expect(401);
    await patch('0193b6a2-7c1e-7d3a-9f00-1a2b3c4d5e6f', body).expect(404);
    await patch('not-an-id', body).expect(400);
    await db
      .update(updates)
      .set({ deletedAt: new Date() })
      .where(eq(updates.id, made.id));
    await patch(made.id, body).expect(404);
  });

  it('refuses a list with no files, more than five, or a file that is not this update’s', async () => {
    const made = await post(1);
    const other = await post(1);
    await patch(made.id, { ...whole, media: [] }).expect(400);
    const six = await Promise.all(
      [...Array(6)].map(async () => ({ key: await upload() })),
    );
    await patch(made.id, { ...whole, media: six }).expect(400);
    await patch(made.id, { ...whole, media: keep(other.media) }).expect(400);
    await patch(made.id, {
      ...whole,
      media: [...keep(made.media), ...keep(made.media)],
    }).expect(400);
    expect((await stored(made.id)).map((r) => r.id)).toEqual(
      made.media.map((m) => m.id),
    );
  });

  it('refuses a horse that is not theirs', async () => {
    const made = await post(1);
    await patch(made.id, {
      ...whole,
      horseId: s.horseTwo.id,
      media: keep(made.media),
    }).expect(400);
  });

  it('refuses a new file that never arrived, is not theirs, is used or is the wrong size', async () => {
    const made = await post(1);
    const other = await post(1);
    const media = keep(made.media);
    const check = (key: string) =>
      patch(made.id, { ...whole, media: [...media, { key }] }).expect(400);
    const missing = (
      await request(server())
        .post('/updates/uploads')
        .set(as(s.token.one))
        .send({ contentType: 'image/jpeg', bytes: 1000 })
    ).body.key as string;
    await check(missing);
    await check(await upload('image/jpeg', 1000, s.token.two));
    const used = await stored(other.id);
    await check(used[0]!.mediaKey);
    const own = await stored(made.id);
    await check(own[0]!.mediaKey);
    const big = await upload();
    storage.files.set(big, {
      bytes: 11 * 1024 * 1024,
      contentType: 'image/jpeg',
    });
    await check(big);
    await check(`${mediaKeyPrefix(s.accounts.one.id)}bad.jpg`);
    expect(await stored(made.id)).toHaveLength(1);
  });

  it('refuses words with a blocked word and leaves the update as it was (decision 0116)', async () => {
    const made = await post(1, { description: 'Morning gallop' });
    const res = await patch(made.id, {
      ...whole,
      description: 'What a shitty morning',
      media: keep(made.media),
    }).expect(400);
    expect(res.body.errorCode).toBe('words_not_allowed');
    const [row] = await db
      .select({ description: updates.description, editedAt: updates.editedAt })
      .from(updates)
      .where(eq(updates.id, made.id));
    expect(row).toEqual({ description: 'Morning gallop', editedAt: null });
  });

  it('asks a trainer who has not agreed to the community rules to do so first', async () => {
    const other = await seedStable(db, 'editingrules', { rulesAgreed: false });
    const [row] = await db
      .insert(updates)
      .values({
        trainerId: other.accounts.one.id,
        postedBy: other.accounts.one.id,
      })
      .returning();
    const res = await patch(
      row!.id,
      { ...whole, media: [{ id: row!.id }] },
      other.token.one,
    ).expect(403);
    expect(res.body.errorCode).toBe('community_rules_not_agreed');
    await db.delete(updates).where(inArray(updates.id, [row!.id]));
  });
});
