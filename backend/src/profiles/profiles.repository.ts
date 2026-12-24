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
import { profiles } from '../database/schema/index.js';
import { forgetPhones, type ForgottenPhone } from './forget-phones.js';
import type { Invite } from './profiles.schemas.js';

const accountColumns = {
  id: profiles.id,
  fullName: profiles.fullName,
  email: profiles.email,
  role: profiles.role,
  status: profiles.status,
  photoKey: profiles.photoKey,
  createdAt: profiles.createdAt,
};

// Re-checked in every write, so two admin requests cannot both change an account that was just removed.
const changeable = (id: string) =>
  and(
    eq(profiles.id, id),
    ne(profiles.status, 'removed'),
    ne(profiles.role, 'system_admin'),
  );

export type RemovedAccess = { cognitoId: string; phones: ForgottenPhone[] };

// The account stays for the admin record; its phones are forgotten so they stop getting members' news.
// Takes the caller's transaction, so closing a report can remove access in its own step (decision 0075).
// Answers what the caller still has to end outside our database, once the transaction has committed.
export async function removeAccess(
  tx: Transaction,
  actorId: string,
  id: string,
): Promise<RemovedAccess | null> {
  const [row] = await tx
    .update(profiles)
    .set({ status: 'removed' })
    .where(changeable(id))
    .returning({ cognitoId: profiles.cognitoId });
  if (!row) return null;
  const phones = await forgetPhones(tx, id);
  await recordAudit(tx, {
    actorId,
    action: 'remove',
    targetTable: 'profiles',
    targetId: id,
    details: {},
  });
  return { cognitoId: row.cognitoId, phones };
}

@Injectable()
export class ProfilesRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  private select() {
    return this.db.select(accountColumns).from(profiles);
  }

  // A to Z, one page at a time: the cursor is the last account seen, and the next rows are the ones after it in the same order.
  list(limit: number, after?: string) {
    return this.select()
      .where(
        and(
          // A deleted account is an empty record kept for the admin record, never a member to list.
          isNull(profiles.deletedAt),
          after === undefined
            ? undefined
            : sql`(${profiles.fullName}, ${profiles.id}) > (select ${profiles.fullName}, ${profiles.id} from ${profiles} where ${profiles.id} = ${after})`,
        ),
      )
      .orderBy(asc(profiles.fullName), asc(profiles.id))
      .limit(limit + 1);
  }

  // Only the id and the name: the members' area must never learn a trainer's email or status.
  trainers(limit: number, after?: string) {
    return this.db
      .select({
        id: profiles.id,
        fullName: profiles.fullName,
        photoKey: profiles.photoKey,
      })
      .from(profiles)
      .where(
        and(
          eq(profiles.role, 'trainer'),
          ne(profiles.status, 'removed'),
          after === undefined
            ? undefined
            : sql`(lower(${profiles.fullName}), ${profiles.id}) > (select lower(${profiles.fullName}), ${profiles.id} from ${profiles} where ${profiles.id} = ${after})`,
        ),
      )
      .orderBy(sql`lower(${profiles.fullName})`, asc(profiles.id))
      .limit(limit + 1);
  }

  async find(id: string) {
    const [row] = await this.select().where(
      and(eq(profiles.id, id), isNull(profiles.deletedAt)),
    );
    return row;
  }

  // Only the member's own row, from their own sign-in, never an id from the request (decision 0089).
  async setPhoto(id: string, photoKey: string | null): Promise<void> {
    await this.db.update(profiles).set({ photoKey }).where(eq(profiles.id, id));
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
          details: { role: input.role },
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
      const [found] = await tx
        .select({ id: profiles.id })
        .from(profiles)
        .where(changeable(id))
        .for('update');
      if (!found) return false;
      await tx.update(profiles).set({ fullName }).where(eq(profiles.id, id));
      await recordAudit(tx, {
        actorId: member.id,
        action: 'rename',
        targetTable: 'profiles',
        targetId: id,
        details: {},
      });
      return true;
    });
  }

  remove(member: Member, id: string): Promise<RemovedAccess | null> {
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
