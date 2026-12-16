import { ConflictException, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, isNull, lt, ne, or, sql } from 'drizzle-orm';
import { recordAudit } from '../audit/audit.repository.js';
import type { Member } from '../auth/member.js';
import type { Database, Transaction } from '../database/database.js';
import {
  pgConstraint,
  pgErrorCode,
  UNIQUE_VIOLATION,
} from '../database/errors.js';
import { devices, profiles } from '../database/schema/index.js';
import type { ChangeRole, Invite } from './profiles.schemas.js';

const accountColumns = {
  id: profiles.id,
  fullName: profiles.fullName,
  email: profiles.email,
  role: profiles.role,
  status: profiles.status,
  createdAt: profiles.createdAt,
};

// Re-checked in every write, so two admin requests cannot both change an account that was just removed.
const changeable = (id: string) =>
  and(
    eq(profiles.id, id),
    ne(profiles.status, 'removed'),
    ne(profiles.role, 'system_admin'),
  );

// The account stays for the admin record; its phones are forgotten so they stop getting members' news.
// Takes the caller's transaction, so closing a report can remove access in its own step (decision 0075).
export async function removeAccess(
  tx: Transaction,
  actorId: string,
  id: string,
): Promise<boolean> {
  const [row] = await tx
    .update(profiles)
    .set({ status: 'removed' })
    .where(changeable(id))
    .returning({ fullName: profiles.fullName });
  if (!row) return false;
  await tx.delete(devices).where(eq(devices.profileId, id));
  await recordAudit(tx, {
    actorId,
    action: 'remove',
    targetTable: 'profiles',
    targetId: id,
    details: { fullName: row.fullName },
  });
  return true;
}

@Injectable()
export class ProfilesRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  private select() {
    return this.db.select(accountColumns).from(profiles);
  }

  // The stable has tens of accounts, so the admin's list comes in one answer, A to Z.
  list() {
    return this.select().orderBy(asc(profiles.fullName), asc(profiles.id));
  }

  // Only the id and the name: the members' area must never learn a trainer's email or status.
  trainers() {
    return this.db
      .select({ id: profiles.id, fullName: profiles.fullName })
      .from(profiles)
      .where(and(eq(profiles.role, 'trainer'), ne(profiles.status, 'removed')))
      .orderBy(sql`lower(${profiles.fullName})`, asc(profiles.id));
  }

  async find(id: string) {
    const [row] = await this.select().where(eq(profiles.id, id));
    return row;
  }

  // The member's own account, with the rules version they agreed to, so the app knows whether to ask.
  async findOwn(id: string) {
    const [row] = await this.db
      .select({ ...accountColumns, rulesVersion: profiles.rulesVersion })
      .from(profiles)
      .where(eq(profiles.id, id));
    return row;
  }

  // Only an older or missing agreement is replaced, so agreeing twice keeps the first time.
  async acceptRules(id: string, version: number) {
    await this.db
      .update(profiles)
      .set({ rulesAcceptedAt: sql`now()`, rulesVersion: version })
      .where(
        and(
          eq(profiles.id, id),
          ne(profiles.status, 'removed'),
          or(isNull(profiles.rulesVersion), lt(profiles.rulesVersion, version)),
        ),
      );
  }

  // beforeCommit runs last inside the transaction, so a failed invite email also undoes the new account.
  async invite(
    member: Member,
    input: Invite & { cognitoId: string },
    beforeCommit: () => Promise<void>,
  ): Promise<string> {
    try {
      return await this.db.transaction(async (tx) => {
        const [row] = await tx
          .insert(profiles)
          .values({
            cognitoId: input.cognitoId,
            email: input.email,
            fullName: input.fullName,
            role: input.role,
            status: 'invited',
          })
          .returning({ id: profiles.id });
        await recordAudit(tx, {
          actorId: member.id,
          action: 'invite',
          targetTable: 'profiles',
          targetId: row!.id,
          details: { email: input.email, role: input.role },
        });
        await beforeCommit();
        return row!.id;
      });
    } catch (error) {
      throw accountConflict(error) ?? error;
    }
  }

  rename(member: Member, id: string, fullName: string): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [before] = await tx
        .select({ fullName: profiles.fullName })
        .from(profiles)
        .where(changeable(id))
        .for('update');
      if (!before) return false;
      await tx.update(profiles).set({ fullName }).where(eq(profiles.id, id));
      await recordAudit(tx, {
        actorId: member.id,
        action: 'rename',
        targetTable: 'profiles',
        targetId: id,
        details: { from: before.fullName, to: fullName },
      });
      return true;
    });
  }

  async changeRole(
    member: Member,
    id: string,
    input: ChangeRole,
  ): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [before] = await tx
        .select({ role: profiles.role })
        .from(profiles)
        .where(changeable(id))
        .for('update');
      if (!before) return false;
      await tx
        .update(profiles)
        .set({ role: input.role })
        .where(eq(profiles.id, id));
      await recordAudit(tx, {
        actorId: member.id,
        action: 'change_role',
        targetTable: 'profiles',
        targetId: id,
        details: { from: before.role, to: input.role },
      });
      return true;
    });
  }

  remove(member: Member, id: string): Promise<boolean> {
    return this.db.transaction((tx) => removeAccess(tx, member.id, id));
  }
}

// The email is the one thing two accounts may not share; any other repeat is the same account twice.
function accountConflict(error: unknown) {
  if (pgErrorCode(error) !== UNIQUE_VIOLATION) return undefined;
  const constraint = pgConstraint(error);
  if (constraint === 'profiles_email_key')
    return new ConflictException('This email already has an account');
  return new ConflictException('This account already exists');
}
