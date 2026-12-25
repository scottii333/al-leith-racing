import { ConflictException, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, gt, isNull, lt, ne, or, sql } from 'drizzle-orm';
import { recordAudit } from '../audit/audit.repository.js';
import type { Member } from '../auth/member.js';
import { madeInGroupOf } from '../auth/member-visibility.js';
import type { Database, Transaction } from '../database/database.js';
import {
  pgConstraint,
  pgErrorCode,
  UNIQUE_VIOLATION,
} from '../database/errors.js';
import { auditLog, profiles } from '../database/schema/index.js';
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

// What the admin record keeps of an invite, the first and every later one: never a name or email (decision 0066).
const inviteDetails = ({
  role,
  isReview,
}: {
  role: string;
  isReview: boolean;
}) => ({
  role,
  ...(isReview && { account: 'review' }),
});

// Counted in the admin record, so the first invite counts too and a failed email does not.
async function invitedInTheLastMinute(tx: Transaction, id: string) {
  const [recent] = await tx
    .select({ id: auditLog.id })
    .from(auditLog)
    .where(
      and(
        eq(auditLog.targetTable, 'profiles'),
        eq(auditLog.targetId, id),
        eq(auditLog.action, 'invite'),
        gt(auditLog.createdAt, sql`now() - interval '1 minute'`),
      ),
    )
    .limit(1);
  return recent !== undefined;
}

export type InviteAgainResult = 'sent' | 'gone' | 'signed-in' | 'too-soon';

@Injectable()
export class ProfilesRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // For the admin only, who also sees which accounts are the stores' reviewers (R38).
  private select() {
    return this.db
      .select({ ...accountColumns, isReview: profiles.isReview })
      .from(profiles);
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
  // The cursor asks R38 too, so an id of the other group answers like one that does not exist.
  trainers(member: Member, limit: number, after?: string) {
    const inGroup = madeInGroupOf(member, profiles.id);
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
          inGroup,
          after === undefined
            ? undefined
            : sql`(lower(${profiles.fullName}), ${profiles.id}) > (select lower(${profiles.fullName}), ${profiles.id} from ${profiles} where ${profiles.id} = ${after} and ${inGroup})`,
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

  // Only from "invited", so an account removed in the meantime never comes back.
  async markSignedIn(id: string): Promise<void> {
    await this.db
      .update(profiles)
      .set({ status: 'active' })
      .where(and(eq(profiles.id, id), eq(profiles.status, 'invited')));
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
            isReview: input.isReview,
            status: 'invited',
          })
          .returning({ id: profiles.id });
        await recordAudit(tx, {
          actorId: member.id,
          action: 'invite',
          targetTable: 'profiles',
          targetId: row!.id,
          details: inviteDetails(input),
        });
        await beforeCommit();
        return row!.id;
      });
    } catch (error) {
      throw accountConflict(error) ?? error;
    }
  }

  // The lock makes two taps wait for each other, so both cannot pass the one-minute check.
  // The email goes out last inside the transaction, so a failed one leaves no record and may be tried again.
  inviteAgain(
    member: Member,
    id: string,
    sendEmail: (email: string) => Promise<void>,
  ): Promise<InviteAgainResult> {
    return this.db.transaction(async (tx) => {
      const [found] = await tx
        .select({
          email: profiles.email,
          role: profiles.role,
          status: profiles.status,
          isReview: profiles.isReview,
        })
        .from(profiles)
        .where(changeable(id))
        .for('update');
      if (!found) return 'gone';
      if (found.status !== 'invited') return 'signed-in';
      if (await invitedInTheLastMinute(tx, id)) return 'too-soon';
      await recordAudit(tx, {
        actorId: member.id,
        action: 'invite',
        targetTable: 'profiles',
        targetId: id,
        details: { ...inviteDetails(found), kind: 'again' },
      });
      await sendEmail(found.email);
      return 'sent';
    });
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
