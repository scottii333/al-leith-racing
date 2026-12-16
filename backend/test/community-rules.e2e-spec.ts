import type { INestApplication } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import { profiles } from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

// Lets one test raise the current rules version, as a new release of the rules would.
const rules = vi.hoisted(() => ({ current: 1 }));
vi.mock('../src/profiles/community-rules.js', async (original) => ({
  ...(await original<object>()),
  get COMMUNITY_RULES_VERSION() {
    return rules.current;
  },
}));

describe('Community rules (e2e, decision 0076)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();

  const me = async (token: string) =>
    (await request(server()).get('/me').set(as(token)).expect(200)).body as {
      id: string;
      rulesToAccept: boolean;
    };
  const accept = (token: string, version: unknown = rules.current) =>
    request(server())
      .post('/me/community-rules')
      .set(as(token))
      .send({ version });
  const saved = async (id: string) => {
    const [row] = await db
      .select({
        at: profiles.rulesAcceptedAt,
        version: profiles.rulesVersion,
      })
      .from(profiles)
      .where(eq(profiles.id, id));
    return row!;
  };

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'rules', { rulesAgreed: false });
  });
  afterAll(() => app.close());

  it('asks every member who never agreed, before the members area', async () => {
    for (const token of [s.token.one, s.token.owner, s.token.admin])
      expect((await me(token)).rulesToAccept).toBe(true);
  });

  it('lets each role agree to the current rules, then stops asking', async () => {
    for (const [token, account] of [
      [s.token.one, s.accounts.one],
      [s.token.owner, s.accounts.owner],
      [s.token.admin, s.accounts.admin],
    ] as const) {
      const res = await accept(token).expect(200);
      expect(res.body).toMatchObject({ id: account.id, rulesToAccept: false });
      expect((await me(token)).rulesToAccept).toBe(false);
      const row = await saved(account.id);
      expect(row.version).toBe(rules.current);
      expect(row.at).toBeInstanceOf(Date);
    }
  });

  it('keeps the first time when a member agrees again', async () => {
    const before = await saved(s.accounts.one.id);
    await accept(s.token.one).expect(200);
    expect(await saved(s.accounts.one.id)).toEqual(before);
  });

  it('refuses rules that are not the current ones (409), and a broken body (400)', async () => {
    await accept(s.token.two, 2).expect(409);
    await accept(s.token.two, 0).expect(400);
    await accept(s.token.two, String(rules.current)).expect(400);
    await request(server())
      .post('/me/community-rules')
      .set(as(s.token.two))
      .send({})
      .expect(400);
    expect(await saved(s.accounts.two.id)).toEqual({
      at: null,
      version: null,
    });
    expect((await me(s.token.two)).rulesToAccept).toBe(true);
  });

  it('asks again when the rules change, and takes only the new version', async () => {
    rules.current = 2;
    try {
      expect((await me(s.token.owner)).rulesToAccept).toBe(true);
      await accept(s.token.owner, 1).expect(409);
      await accept(s.token.owner, 2).expect(200);
      expect((await me(s.token.owner)).rulesToAccept).toBe(false);
      expect((await saved(s.accounts.owner.id)).version).toBe(2);
    } finally {
      rules.current = 1;
    }
  });

  it('never asks again or lowers the agreement when the rules version goes back (rollback)', async () => {
    // A server rolled back to version 1 after members agreed to version 2.
    await db
      .update(profiles)
      .set({ rulesAcceptedAt: new Date(), rulesVersion: 2 })
      .where(eq(profiles.id, s.accounts.admin.id));
    const before = await saved(s.accounts.admin.id);
    expect((await me(s.token.admin)).rulesToAccept).toBe(false);
    await accept(s.token.admin, 1).expect(200);
    expect(await saved(s.accounts.admin.id)).toEqual(before);
  });

  it('needs a sign-in, and refuses removed accounts and accounts without a role', async () => {
    await request(server())
      .post('/me/community-rules')
      .send({ version: rules.current })
      .expect(401);
    await accept(s.token.removed).expect(401);
    await accept(s.token.user).expect(401);
  });
});
