import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import {
  auditLog,
  raceEntries,
  updateComments,
  updates,
} from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
import { daysFromToday } from './support/dates.js';
import { seedStable } from './support/seed.js';

describe('Admin record and bringing back hidden items (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  let updateId: string;
  const server = () => app.getHttpServer();

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'record');
    const [update] = await db
      .insert(updates)
      .values({
        trainerId: s.accounts.one.id,
        horseId: s.horseOne.id,
        postedBy: s.accounts.one.id,
      })
      .returning();
    updateId = update!.id;
  });
  afterAll(() => app.close());

  it('lets only the admin bring back a hidden update, and shows it again', async () => {
    await request(server())
      .delete(`/updates/${updateId}`)
      .set(as(s.token.one))
      .expect(204);
    await request(server())
      .get(`/updates/${updateId}`)
      .set(as(s.token.one))
      .expect(404);
    await request(server())
      .post(`/updates/${updateId}/restore`)
      .set(as(s.token.one))
      .expect(403);
    await request(server())
      .post(`/updates/${updateId}/restore`)
      .set(as(s.token.admin))
      .expect(204);
    await request(server())
      .get(`/updates/${updateId}`)
      .set(as(s.token.one))
      .expect(200);
    await request(server())
      .post(`/updates/${updateId}/restore`)
      .set(as(s.token.admin))
      .expect(404);
  });

  it('brings back a hidden comment only under its own update', async () => {
    const [comment] = await db
      .insert(updateComments)
      .values({ updateId, profileId: s.accounts.owner.id, body: 'Looks well' })
      .returning();
    const url = `/updates/${updateId}/comments/${comment!.id}`;
    await request(server()).delete(url).set(as(s.token.owner)).expect(204);
    await request(server())
      .post(`/updates/${s.horseTwo.id}/comments/${comment!.id}/restore`)
      .set(as(s.token.admin))
      .expect(404);
    await request(server())
      .post(`${url}/restore`)
      .set(as(s.token.admin))
      .expect(204);
  });

  it('brings back a hidden race', async () => {
    const [entry] = await db
      .insert(raceEntries)
      .values({
        horseId: s.horseOne.id,
        trainerId: s.accounts.one.id,
        addedBy: s.accounts.one.id,
        raceName: 'Record Stakes',
        racecourse: 'Meydan',
        raceDate: daysFromToday(3),
      })
      .returning();
    await request(server())
      .delete(`/race-entries/${entry!.id}`)
      .set(as(s.token.one))
      .expect(204);
    await request(server())
      .post(`/race-entries/${entry!.id}/restore`)
      .set(as(s.token.owner))
      .expect(403);
    await request(server())
      .post(`/race-entries/${entry!.id}/restore`)
      .set(as(s.token.admin))
      .expect(204);
  });

  it('shows the admin record to the admin only, newest first, with who did it', async () => {
    await request(server())
      .get('/audit-log')
      .set(as(s.token.owner))
      .expect(403);
    await request(server()).get('/audit-log').expect(401);
    const res = await request(server())
      .get('/audit-log?limit=50')
      .set(as(s.token.admin))
      .expect(200);
    const mine = res.body.items.filter(
      (e: { targetId: string }) => e.targetId === updateId,
    );
    expect(mine.map((e: { action: string }) => e.action)).toEqual([
      'restore',
      'hide',
    ]);
    expect(mine[0].actor).toEqual({
      id: s.accounts.admin.id,
      fullName: s.accounts.admin.fullName,
    });

    const first = await request(server())
      .get('/audit-log?limit=1')
      .set(as(s.token.admin))
      .expect(200);
    const next = await request(server())
      .get('/audit-log')
      .query({ limit: 1, after: first.body.next })
      .set(as(s.token.admin))
      .expect(200);
    expect(next.body.items[0].id).toBeLessThan(first.body.items[0].id);
  });

  it('names the account an entry is about by its current name and email (decision 0066)', async () => {
    const url = `/members/${s.accounts.owner.id}/name`;
    for (const fullName of ['Record Owner First', 'Record Owner Second'])
      await request(server())
        .patch(url)
        .set(as(s.token.admin))
        .send({ fullName })
        .expect(200);
    const res = await request(server())
      .get('/audit-log?limit=50')
      .set(as(s.token.admin))
      .expect(200);
    const renames = res.body.items.filter(
      (e: { targetId: string; action: string }) =>
        e.targetId === s.accounts.owner.id && e.action === 'rename',
    );
    expect(renames).toHaveLength(2);
    for (const entry of renames) {
      expect(entry.details).toEqual({});
      expect(entry.target).toEqual({
        id: s.accounts.owner.id,
        fullName: 'Record Owner Second',
        email: s.accounts.owner.email,
      });
    }
  });

  it('has no account to name when an entry is about something else', async () => {
    const res = await request(server())
      .get('/audit-log?limit=50')
      .set(as(s.token.admin))
      .expect(200);
    const hides = res.body.items.filter(
      (e: { targetId: string }) => e.targetId === updateId,
    );
    expect(hides.length).toBeGreaterThan(0);
    for (const entry of hides) expect(entry.target).toBeNull();
  });

  it('never sends the names and emails that older entries still hold', async () => {
    const reportId = randomUUID();
    const base = { actorId: s.accounts.admin.id, targetId: s.accounts.two.id };
    await db.insert(auditLog).values([
      {
        ...base,
        action: 'invite',
        targetTable: 'profiles',
        details: { email: 'legacy.person@example.com', role: 'trainer' },
      },
      {
        ...base,
        action: 'rename',
        targetTable: 'profiles',
        details: { from: 'Legacy Old Name', to: 'Legacy New Name' },
      },
      {
        ...base,
        action: 'remove',
        targetTable: 'profiles',
        details: { fullName: 'Legacy Removed Person' },
      },
      {
        ...base,
        targetId: reportId,
        action: 'close_report',
        targetTable: 'reports',
        details: { kind: 'update', action: 'remove_content' },
      },
    ]);
    const res = await request(server())
      .get('/audit-log?limit=50')
      .set(as(s.token.admin))
      .expect(200);
    const sent = JSON.stringify(res.body);
    for (const text of [
      'legacy.person@example.com',
      'Legacy Old Name',
      'Legacy New Name',
      'Legacy Removed Person',
    ])
      expect(sent).not.toContain(text);
    const byAction = (action: string, targetId: string) =>
      res.body.items.find(
        (e: { action: string; targetId: string }) =>
          e.action === action && e.targetId === targetId,
      );
    expect(byAction('invite', s.accounts.two.id).details).toEqual({
      role: 'trainer',
    });
    expect(byAction('close_report', reportId).details).toEqual({
      kind: 'update',
      action: 'remove_content',
    });
  });
});
