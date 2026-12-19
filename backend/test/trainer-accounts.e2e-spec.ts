import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import { profiles } from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

describe('Trainer accounts (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  let invited: typeof profiles.$inferSelect;
  let removed: typeof profiles.$inferSelect;
  const server = () => app.getHttpServer();

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'tacc');
    // Small letters on purpose: A to Z must not put capitals first.
    [invited, removed] = await db
      .insert(profiles)
      .values([
        {
          cognitoId: 'tacc-trainer-three',
          email: 'tacc-trainer-three@example.com',
          fullName: 'tacc trainer three',
          role: 'trainer',
          status: 'invited',
        },
        {
          cognitoId: 'tacc-trainer-gone',
          email: 'tacc-trainer-gone@example.com',
          fullName: 'Tacc Trainer Gone',
          role: 'trainer',
          status: 'removed',
        },
      ])
      .returning();
  });
  afterAll(() => app.close());

  // Other test files add trainers to the same database, so only this file's accounts are compared.
  const mine = (items: { id: string }[]) => {
    const ids = [s.accounts.one.id, s.accounts.two.id, invited.id, removed.id];
    return items.filter((item) => ids.includes(item.id));
  };

  it('lists the trainer accounts A to Z for owners and the admin, with only the id, full name and photo link', async () => {
    for (const token of [s.token.owner, s.token.admin]) {
      const res = await request(server())
        .get('/trainer-accounts')
        .set(as(token))
        .expect(200);
      expect(Object.keys(res.body)).toEqual(['items']);
      expect(mine(res.body.items)).toEqual([
        { id: s.accounts.one.id, fullName: 'Tacc Trainer One', photoUrl: null },
        { id: invited.id, fullName: 'tacc trainer three', photoUrl: null },
        { id: s.accounts.two.id, fullName: 'Tacc Trainer Two', photoUrl: null },
      ]);
      for (const item of res.body.items)
        expect(Object.keys(item).sort()).toEqual([
          'fullName',
          'id',
          'photoUrl',
        ]);
      const ids = res.body.items.map((item: { id: string }) => item.id);
      expect(ids).not.toContain(s.accounts.owner.id);
      expect(ids).not.toContain(s.accounts.admin.id);
      expect(JSON.stringify(res.body)).not.toMatch(/@|email|status|role/);
    }
  });

  it('refuses trainers, who see only their own things (R3), and visitors', async () => {
    await request(server())
      .get('/trainer-accounts')
      .set(as(s.token.one))
      .expect(403);
    await request(server()).get('/trainer-accounts').expect(401);
    await request(server())
      .get('/trainer-accounts')
      .set(as(s.token.removed))
      .expect(401);
  });
});
