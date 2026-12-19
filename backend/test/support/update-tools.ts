import request from 'supertest';
import { as } from './test-app.js';
import type { FakeMediaStorage } from './fake-media-storage.js';
import type { seedStable } from './seed.js';

export type MediaFile = { id: string; position: number; kind: string };

// The phone's side of posting and editing an update, shared by the editing tests.
export function updateTools(
  server: () => Parameters<typeof request>[0],
  storage: () => FakeMediaStorage,
  seed: () => Awaited<ReturnType<typeof seedStable>>,
) {
  // Asks for a link, then the file lands in the fake storage.
  const upload = async (
    contentType = 'image/jpeg',
    bytes = 1000,
    token = seed().token.one,
  ) => {
    const res = await request(server())
      .post('/updates/uploads')
      .set(as(token))
      .send({ contentType, bytes })
      .expect(201);
    const key = (res.body as { key: string }).key;
    storage().files.set(key, { bytes, contentType });
    return key;
  };
  const post = async (count = 2, extra: object = {}) => {
    const media = await Promise.all(
      [...Array(count)].map(async () => ({ key: await upload() })),
    );
    const res = await request(server())
      .post('/updates')
      .set(as(seed().token.one))
      .send({ media, ...extra })
      .expect(201);
    return res.body as {
      id: string;
      media: MediaFile[];
      editedAt: string | null;
    };
  };
  const patch = (id: string, body: object, token = seed().token.one) =>
    request(server()).patch(`/updates/${id}`).set(as(token)).send(body);
  const keep = (files: MediaFile[]) => files.map(({ id }) => ({ id }));
  return { upload, post, patch, keep };
}
