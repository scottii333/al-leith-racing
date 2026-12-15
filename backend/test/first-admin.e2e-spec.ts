import type { INestApplication } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { App } from 'supertest/types.js';
import type { Transaction } from '../src/database/database.js';
import { profiles } from '../src/database/schema/index.js';
import { createFirstAdmin } from '../src/profiles/first-admin.repository.js';
import { createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

const admin = {
  email: 'first-admin@example.com',
  fullName: 'First Admin',
  cognitoId: '10bc199c-1071-7077-1503-27a21402ba6e',
};

describe('The first system admin command (e2e)', () => {
  let app: INestApplication<App>;
  let db: Awaited<ReturnType<typeof createTestApp>>['db'];

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    await seedStable(db, 'firstadmin');
  });
  afterAll(() => app.close());

  // Other test files leave system admins behind, so each test runs with them removed and undoes it all after.
  async function withNoAdmin(check: (tx: Transaction) => Promise<void>) {
    const undo = new Error('undo');
    await db
      .transaction(async (tx) => {
        await tx
          .update(profiles)
          .set({ status: 'removed' })
          .where(eq(profiles.role, 'system_admin'));
        await check(tx);
        throw undo;
      })
      .catch((error: unknown) => {
        if (error !== undo) throw error;
      });
  }

  it('creates an active system admin linked to the Cognito account', () =>
    withNoAdmin(async (tx) => {
      const result = await createFirstAdmin(tx, admin);
      expect(result.done).toBe(true);
      const [row] = await tx
        .select()
        .from(profiles)
        .where(eq(profiles.cognitoId, admin.cognitoId));
      expect(row).toMatchObject({
        ...admin,
        role: 'system_admin',
        status: 'active',
        trainerId: null,
      });
    }));

  it('refuses a second system admin', () =>
    withNoAdmin(async (tx) => {
      await createFirstAdmin(tx, admin);
      const second = {
        email: 'second@example.com',
        fullName: 'Second Admin',
        cognitoId: '20bc199c-1071-7077-1503-27a21402ba6e',
      };
      expect(await createFirstAdmin(tx, second)).toEqual({
        done: false,
        reason: 'admin-exists',
      });
    }));

  it('refuses while a system admin exists from before', async () => {
    expect(await createFirstAdmin(db, admin)).toEqual({
      done: false,
      reason: 'admin-exists',
    });
  });

  it('refuses an email or Cognito account that another profile has', () =>
    withNoAdmin(async (tx) => {
      const taken = { ...admin, email: 'firstadmin-owner@example.com' };
      expect(await createFirstAdmin(tx, taken)).toEqual({
        done: false,
        reason: 'already-used',
      });
    }));
});
