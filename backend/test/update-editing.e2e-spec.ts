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

describe('Editing an update (e2e, decision 0085)', () => {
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
    s = await seedStable(db, 'editing');
  });
  afterAll(async () => {
    await db.delete(updates).where(eq(updates.trainerId, s.accounts.one.id));
    await db.delete(updates).where(eq(updates.trainerId, s.accounts.two.id));
    await app.close();
  });

  it('changes the words, feeling and horse, marks the edit and answers like reading it', async () => {
    const made = await post(1);
    expect(made.editedAt).toBeNull();
    const res = await patch(made.id, {
      horseId: s.horseOne.id,
      feeling: 'calm',
      description: '  Back on the track  ',
      media: keep(made.media),
    }).expect(200);
    expect(res.body).toMatchObject({
      description: 'Back on the track',
      feeling: 'calm',
      horse: { id: s.horseOne.id },
    });
    expect(res.body.editedAt).toEqual(expect.any(String));
    const read = await request(server())
      .get(`/updates/${made.id}`)
      .set(as(s.token.owner))
      .expect(200);
    expect(read.body).toEqual(res.body);
    const feed = await request(server())
      .get(`/updates?trainerId=${s.accounts.one.id}`)
      .set(as(s.token.one))
      .expect(200);
    const listed = feed.body.items.find(
      (u: { id: string }) => u.id === made.id,
    );
    expect(listed.editedAt).toBe(res.body.editedAt);
    const fresh = feed.body.items.find((u: { id: string }) => u.id !== made.id);
    if (fresh) expect(fresh).toHaveProperty('editedAt');
  });

  it('clears the horse, feeling and words with null or blank words', async () => {
    const made = await post(1, {
      horseId: s.horseOne.id,
      feeling: 'proud',
      description: 'Morning gallop',
    });
    const res = await patch(made.id, {
      ...whole,
      description: '   ',
      media: keep(made.media),
    }).expect(200);
    expect(res.body).toMatchObject({
      horse: null,
      feeling: null,
      description: null,
    });
    expect(res.body.editedAt).not.toBeNull();
  });

  it('answers 200 to a save with nothing changed and leaves the edit mark as it was', async () => {
    const made = await post(2, { feeling: 'happy', description: 'Same' });
    const body = {
      ...whole,
      feeling: 'happy',
      description: 'Same',
      media: keep(made.media),
    };
    const first = await patch(made.id, body).expect(200);
    expect(first.body.editedAt).toBeNull();
    const changed = await patch(made.id, { ...body, feeling: 'sad' }).expect(
      200,
    );
    const again = await patch(made.id, { ...body, feeling: 'sad' }).expect(200);
    expect(again.body.editedAt).toBe(changed.body.editedAt);
  });

  it('keeps, removes, adds and reorders files, numbering them 1 to n', async () => {
    const made = await post(3);
    const [a, b, c] = made.media as [File, File, File];
    const added = await upload('video/mp4', 5000);
    const res = await patch(made.id, {
      ...whole,
      media: [{ id: c.id }, { key: added, seconds: 20 }, { id: a.id }],
    }).expect(200);
    expect(res.body.media.map((m: File) => [m.position, m.kind])).toEqual([
      [1, 'photo'],
      [2, 'video'],
      [3, 'photo'],
    ]);
    expect(res.body.media[0].id).toBe(c.id);
    expect(res.body.media[2].id).toBe(a.id);
    expect(res.body.media[1].seconds).toBe(20);
    expect(res.body.editedAt).not.toBeNull();
    const rows = await stored(made.id);
    expect(rows.map((r) => r.position)).toEqual([1, 2, 3]);
    expect(rows.map((r) => r.id)).not.toContain(b.id);
    // The removed file stays in storage; the nightly clean-up (decision 0122) deals with it.
    expect(storage.files.size).toBeGreaterThan(0);
  });

  it('reorders five files at once and takes a removed file’s place back', async () => {
    const made = await post(5);
    const reversed = [...made.media].reverse();
    const res = await patch(made.id, {
      ...whole,
      media: keep(reversed),
    }).expect(200);
    expect(res.body.media.map((m: File) => m.id)).toEqual(
      reversed.map((m) => m.id),
    );
    const [first] = made.media as [File];
    const smaller = await patch(made.id, {
      ...whole,
      media: keep([first]),
    }).expect(200);
    expect(smaller.body.media).toHaveLength(1);
  });
});
