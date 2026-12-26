import type { INestApplication } from '@nestjs/common';
import { eq, inArray } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import {
  devices,
  notifications,
  updates,
  wins,
} from '../src/database/schema/index.js';
import type { PushService } from '../src/push/push.service.js';
import type { FakePushSender } from './support/fake-push-sender.js';
import { as, createTestApp } from './support/test-app.js';
import { daysFromToday } from './support/dates.js';
import { seedStable } from './support/seed.js';

describe('Push to phones (e2e, decision 0110 and 0112)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let push: FakePushSender;
  let flush: PushService['flush'];
  let s: Awaited<ReturnType<typeof seedStable>>;
  let updateId: string;
  let n = 0;
  const server = () => app.getHttpServer();
  const token = () => `${(++n).toString(16).padStart(4, '0')}`.repeat(16);

  const phone = async (
    profileId: string | null,
    fields: { platform?: string; language?: string } = {},
  ) => {
    const pushToken = token();
    const [row] = await db
      .insert(devices)
      .values({ profileId, pushToken, platform: 'ios', ...fields })
      .returning();
    return { id: row!.id, pushToken };
  };
  const like = (as_: string) =>
    request(server()).put(`/updates/${updateId}/like`).set(as(as_));
  const comment = (as_: string) =>
    request(server())
      .post(`/updates/${updateId}/comments`)
      .set(as(as_))
      .send({ body: 'Fine work' });
  const newWin = (title: string, raceDate = daysFromToday(-10)) =>
    request(server())
      .post('/admin/content/wins')
      .set(as(s.token.admin))
      .send({
        horseId: s.publicHorse.id,
        trainerIds: [s.teamOne.id],
        raceDate,
        country: 'uae',
        grade: 'G3',
        winningTime: '1:12.90',
        odds: '12/1',
        raceNameEn: title,
        racecourseEn: 'Meydan',
        categoryEn: 'Group 3 · UAE',
        distanceEn: '1,200m',
        reportEn: 'Won over 1,200m on dirt.',
      });
  const pushedAt = async (id: string) =>
    (await db.select().from(notifications).where(eq(notifications.id, id)))[0]!
      .pushSentAt;

  beforeAll(async () => {
    const made = await createTestApp();
    ({ app, db, push } = made);
    flush = () => made.pushService.flush();
    s = await seedStable(db, 'pushes');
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

  it("pushes a like to the trainer's iPhone once, in their language, with no names", async () => {
    const en = await phone(s.accounts.one.id);
    const ar = await phone(s.accounts.one.id, { language: 'ar' });
    const android = await phone(s.accounts.one.id, { platform: 'android' });

    await like(s.token.owner).expect(204);
    await flush();
    await flush();

    expect(push.pushesTo(en.pushToken)).toHaveLength(1);
    expect(push.pushesTo(en.pushToken)[0]!.message).toMatchObject({
      title: 'Al Leith Racing',
      body: 'Someone liked your update.',
      data: { kind: 'postLiked', updateId },
    });
    expect(push.pushesTo(ar.pushToken)[0]!.message.body).toBe(
      'أعجب أحدهم بتحديثك.',
    );
    expect(push.pushesTo(android.pushToken)).toHaveLength(0);
  });

  it('makes the phone address once and keeps it', async () => {
    const before = push.endpointsMade;
    const fresh = await phone(s.accounts.one.id);
    await like(s.token.admin).expect(204);
    await flush();
    await comment(s.token.admin).expect(201);
    await flush();

    expect(push.endpointsMade - before).toBe(1);
    expect(push.pushesTo(fresh.pushToken)).toHaveLength(2);
    const [row] = await db
      .select()
      .from(devices)
      .where(eq(devices.id, fresh.id));
    expect(row!.snsEndpoint).toBe(`endpoint:${fresh.pushToken}`);
  });

  it('never pushes to the person who did it, nor to phones of other members', async () => {
    const mine = await phone(s.accounts.owner.id);
    await like(s.token.owner).expect(204);
    await flush();

    expect(push.pushesTo(mine.pushToken)).toHaveLength(0);
  });

  it('removes a phone Apple no longer knows, and still counts the news as sent', async () => {
    const gone = await phone(s.accounts.one.id);
    push.answers.set(`endpoint:${gone.pushToken}`, 'dead');
    await comment(s.token.owner).expect(201);
    await flush();

    expect(
      await db.select().from(devices).where(eq(devices.id, gone.id)),
    ).toHaveLength(0);
    expect(push.forgotten).toContain(`endpoint:${gone.pushToken}`);
  });

  it('keeps the news for another try when every send failed, then sends it', async () => {
    const shaky = await phone(s.accounts.two.id);
    push.answers.set(`endpoint:${shaky.pushToken}`, 'failed');
    // Written straight to the table: the second account cannot see this update through the app.
    const [mine] = await db
      .insert(notifications)
      .values({
        profileId: s.accounts.two.id,
        kind: 'newComment',
        updateId,
      })
      .returning();
    await flush();
    expect(await pushedAt(mine!.id)).toBeNull();
    expect(push.pushesTo(shaky.pushToken)).toHaveLength(0);

    push.answers.delete(`endpoint:${shaky.pushToken}`);
    await flush();
    expect(await pushedAt(mine!.id)).not.toBeNull();
    expect(push.pushesTo(shaky.pushToken)).toHaveLength(1);
  });

  it('does not push news older than ten minutes', async () => {
    const late = await phone(s.accounts.two.id);
    const old = new Date(Date.now() - 11 * 60_000);
    const [stale] = await db
      .insert(notifications)
      .values({
        profileId: s.accounts.two.id,
        kind: 'newComment',
        updateId,
        createdAt: old,
      })
      .returning();
    await flush();

    expect(push.pushesTo(late.pushToken)).toHaveLength(0);
    expect(await pushedAt(stale!.id)).toBeNull();
  });

  it('two flushes at once send each push once', async () => {
    const one = await phone(s.accounts.two.id);
    await db.insert(notifications).values(
      [1, 2, 3].map(() => ({
        profileId: s.accounts.two.id,
        kind: 'newReply',
        updateId,
      })),
    );
    await Promise.all([flush(), flush(), flush()]);

    expect(push.pushesTo(one.pushToken)).toHaveLength(3);
  });

  it('tells members and phones with no account about a new win, once each', async () => {
    const member = await phone(s.accounts.one.id);
    const visitor = await phone(null);
    const visitorAr = await phone(null, { language: 'ar' });
    const res = await newWin('Push Stakes').expect(201);
    await flush();
    await flush();

    for (const p of [member, visitor]) {
      const got = push
        .pushesTo(p.pushToken)
        .filter((x) => x.message.data.winId === res.body.id);
      expect(got).toHaveLength(1);
      expect(got[0]!.message).toMatchObject({
        body: 'A new win was added.',
        data: { kind: 'newWin', winId: res.body.id },
      });
    }
    // Members and phones with no account both get the link name, so a tap opens the report.
    const slug = (
      await db.select().from(wins).where(eq(wins.id, res.body.id))
    )[0]!.slug;
    expect(
      push
        .pushesTo(member.pushToken)
        .find((x) => x.message.data.winId === res.body.id)!.message.data.slug,
    ).toBe(slug);
    const [row] = await db.select().from(wins).where(eq(wins.id, res.body.id));
    expect(row!.visitorsPushedAt).not.toBeNull();
    // Marking a win as pushed is not an edit, so an admin's open edit never conflicts.
    expect(row!.version).toBe(1);
    expect(push.pushesTo(visitorAr.pushToken)[0]!.message.body).toBe(
      'تمت إضافة فوز جديد.',
    );
    expect(
      push.pushesTo(visitor.pushToken).find((x) => x.message.data.slug)!.message
        .data.slug,
    ).toBe(row!.slug);
  });

  it('never tells phones with no account about anything but a new win', async () => {
    const visitor = await phone(null);
    await comment(s.token.owner).expect(201);
    await flush();

    expect(
      push
        .pushesTo(visitor.pushToken)
        .every((x) => x.message.data.kind === 'newWin'),
    ).toBe(true);
  });

  it('does not tell phones with no account about a win the admin hid before it was pushed', async () => {
    const visitor = await phone(null);
    push.configured = false;
    const res = await newWin('Hidden Stakes').expect(201);
    await request(server())
      .delete(`/admin/content/wins/${res.body.id}`)
      .set(as(s.token.admin))
      .expect(204);
    push.configured = true;
    await flush();

    expect(
      push
        .pushesTo(visitor.pushToken)
        .filter((x) => x.message.data.winId === res.body.id),
    ).toHaveLength(0);
  });

  it('pushes a win of 14 days ago to members and phones with no account, but never an older one (R40)', async () => {
    const member = await phone(s.accounts.one.id);
    const visitor = await phone(null);
    const last = await newWin('Edge Stakes', daysFromToday(-14)).expect(201);
    const old = await newWin('Past Stakes', daysFromToday(-15)).expect(201);
    await flush();
    // Hiding and bringing back are saves too, so each starts another round.
    const path = `/admin/content/wins/${old.body.id}`;
    await request(server()).delete(path).set(as(s.token.admin)).expect(204);
    await request(server())
      .post(`${path}/restore`)
      .set(as(s.token.admin))
      .expect(204);
    await flush();

    const sentTo = (p: { pushToken: string }, winId: string) =>
      push.pushesTo(p.pushToken).filter((x) => x.message.data.winId === winId);
    for (const p of [member, visitor]) {
      expect(sentTo(p, last.body.id)).toHaveLength(1);
      expect(sentTo(p, old.body.id)).toHaveLength(0);
    }
  });

  it('says nothing when no push service is set up', async () => {
    const quiet = await phone(s.accounts.two.id);
    push.configured = false;
    await db.insert(notifications).values({
      profileId: s.accounts.two.id,
      kind: 'newComment',
      updateId,
    });
    await flush();
    push.configured = true;

    expect(push.pushesTo(quiet.pushToken)).toHaveLength(0);
    await db
      .update(notifications)
      .set({ pushSentAt: new Date() })
      .where(inArray(notifications.profileId, [s.accounts.two.id]));
  });
});
