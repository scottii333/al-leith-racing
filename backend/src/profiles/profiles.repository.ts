import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, ne } from 'drizzle-orm';
import { recordAudit } from '../audit/audit.repository.js';
import type { Member } from '../auth/member.js';
import type { Database } from '../database/database.js';
import {
  FOREIGN_KEY_VIOLATION,
  pgErrorCode,
  UNIQUE_VIOLATION,
} from '../database/errors.js';
import { devices, profiles, trainers } from '../database/schema/index.js';
import type { ChangeRole } from './profiles.schemas.js';

const accountColumns = {
  id: profiles.id,
  fullName: profiles.fullName,
  email: profiles.email,
  role: profiles.role,
  status: profiles.status,
  trainerId: profiles.trainerId,
  trainerSlug: trainers.slug,
  trainerName: trainers.fullName,
  createdAt: profiles.createdAt,
};

// Re-checked in every write, so two admin requests cannot both change an account that was just removed.
const changeable = (id: string) =>
  and(
    eq(profiles.id, id),
    ne(profiles.status, 'removed'),
    ne(profiles.role, 'system_admin'),
  );

@Injectable()
export class ProfilesRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  private select() {
    return this.db
      .select(accountColumns)
      .from(profiles)
      .leftJoin(trainers, eq(trainers.id, profiles.trainerId));
  }

  // The stable has tens of accounts, so the admin's list comes in one answer, A to Z.
  list() {
    return this.select().orderBy(asc(profiles.fullName), asc(profiles.id));
  }

  async find(id: string) {
    const [row] = await this.select().where(eq(profiles.id, id));
    return row;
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
    const trainerId = input.role === 'trainer' ? input.trainerId : null;
    try {
      return await this.db.transaction(async (tx) => {
        const [before] = await tx
          .select({ role: profiles.role, trainerId: profiles.trainerId })
          .from(profiles)
          .where(changeable(id))
          .for('update');
        if (!before) return false;
        await tx
          .update(profiles)
          .set({ role: input.role, trainerId })
          .where(eq(profiles.id, id));
        await recordAudit(tx, {
          actorId: member.id,
          action: 'change_role',
          targetTable: 'profiles',
          targetId: id,
          details: { from: before, to: { role: input.role, trainerId } },
        });
        return true;
      });
    } catch (error) {
      if (pgErrorCode(error) === UNIQUE_VIOLATION)
        throw new ConflictException('This trainer already has an account');
      if (pgErrorCode(error) === FOREIGN_KEY_VIOLATION)
        throw new BadRequestException('Unknown trainer');
      throw error;
    }
  }

  // The account stays for the admin record; its phones are forgotten so they stop getting members' news.
  remove(member: Member, id: string): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(profiles)
        .set({ status: 'removed' })
        .where(changeable(id))
        .returning({ fullName: profiles.fullName });
      if (!row) return false;
      await tx.delete(devices).where(eq(devices.profileId, id));
      await recordAudit(tx, {
        actorId: member.id,
        action: 'remove',
        targetTable: 'profiles',
        targetId: id,
        details: { fullName: row.fullName },
      });
      return true;
    });
  }
}
