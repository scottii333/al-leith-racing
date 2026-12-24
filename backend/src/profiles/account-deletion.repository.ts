import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, inArray, isNull, ne, or } from 'drizzle-orm';
import { recordAudit } from '../audit/audit.repository.js';
import type { Database, Transaction } from '../database/database.js';
import {
  dailyUploads,
  horses,
  horseTrainers,
  horseWins,
  notifications,
  profiles,
  raceEntries,
  updateComments,
  updateLikes,
  updateMedia,
  updates,
  updateViews,
} from '../database/schema/index.js';
import {
  DELETED_NAME,
  deletedCognitoId,
  deletedEmail,
} from './account-deletion.rules.js';
import { forgetPhones, type ForgottenPhone } from './forget-phones.js';
import type { AccountTarget } from './profiles.policy.js';

export type ErasedAccount = {
  cognitoId: string;
  // Files to erase from storage once the database change has committed.
  fileKeys: string[];
  phones: ForgottenPhone[];
};

// What the database says when the account cannot go: it is the only system admin left.
export const LAST_ADMIN = 'last_admin';

// Everything in the database that belongs to one member, erased in one transaction (R21, decision 0066).
@Injectable()
export class AccountDeletionRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // Answers nothing when the account is already deleted, so a second try changes nothing.
  // The actor is the member, or the system admin who deletes the account for them (decision 0117).
  erase(
    member: AccountTarget,
    actorId: string,
  ): Promise<ErasedAccount | typeof LAST_ADMIN | undefined> {
    return this.db.transaction(async (tx) => {
      if (
        member.role === 'system_admin' &&
        (await onlyAdminLeft(tx, member.id))
      )
        return LAST_ADMIN;
      const [own] = await tx
        .select({ cognitoId: profiles.cognitoId, photoKey: profiles.photoKey })
        .from(profiles)
        .where(and(eq(profiles.id, member.id), isNull(profiles.deletedAt)))
        .for('update');
      if (!own) return undefined;
      const fileKeys = await filesOf(tx, member.id, own.photoKey);
      const phones = await forgetPhones(tx, member.id);
      await eraseWhatTheyMade(tx, member.id);
      await emptyTheProfile(tx, member.id);
      await recordAudit(tx, {
        actorId,
        action: 'delete_account',
        targetTable: 'profiles',
        targetId: member.id,
        details: {},
      });
      return { cognitoId: own.cognitoId, fileKeys, phones };
    });
  }
}

// Locks every system admin in the same order, so two admins deleting at once cannot both pass this check.
async function onlyAdminLeft(tx: Transaction, id: string): Promise<boolean> {
  const admins = await tx
    .select({ id: profiles.id })
    .from(profiles)
    .where(
      and(eq(profiles.role, 'system_admin'), ne(profiles.status, 'removed')),
    )
    .orderBy(profiles.id)
    .for('update');
  return !admins.some((admin) => admin.id !== id);
}

const myHorses = (tx: Transaction, id: string) =>
  tx.select({ id: horses.id }).from(horses).where(eq(horses.addedBy, id));

const myUpdates = (tx: Transaction, id: string) =>
  or(
    eq(updates.postedBy, id),
    eq(updates.trainerId, id),
    inArray(updates.horseId, myHorses(tx, id)),
  );

async function filesOf(
  tx: Transaction,
  id: string,
  photoKey: string | null,
): Promise<string[]> {
  const media = await tx
    .select({ key: updateMedia.mediaKey, poster: updateMedia.posterKey })
    .from(updateMedia)
    .innerJoin(updates, eq(updates.id, updateMedia.updateId))
    .where(myUpdates(tx, id));
  const horsePhotos = await tx
    .select({ key: horses.photoKey })
    .from(horses)
    .where(eq(horses.addedBy, id));
  const keys = [
    photoKey,
    ...media.flatMap((file) => [file.key, file.poster]),
    ...horsePhotos.map((horse) => horse.key),
  ];
  return keys.filter((key): key is string => key !== null);
}

// Updates take their files' rows, likes, comments, views, notifications and reports with them (cascade).
async function eraseWhatTheyMade(tx: Transaction, id: string) {
  await tx.delete(updates).where(myUpdates(tx, id));
  await tx.delete(updateComments).where(eq(updateComments.profileId, id));
  await tx.delete(updateLikes).where(eq(updateLikes.profileId, id));
  await tx.delete(updateViews).where(eq(updateViews.profileId, id));
  await tx.delete(dailyUploads).where(eq(dailyUploads.profileId, id));
  await tx
    .delete(notifications)
    .where(or(eq(notifications.profileId, id), eq(notifications.actorId, id)));
  await tx
    .delete(raceEntries)
    .where(
      or(
        eq(raceEntries.trainerId, id),
        eq(raceEntries.addedBy, id),
        inArray(raceEntries.horseId, myHorses(tx, id)),
      ),
    );
  await tx
    .delete(horseTrainers)
    .where(
      or(
        eq(horseTrainers.trainerId, id),
        inArray(horseTrainers.horseId, myHorses(tx, id)),
      ),
    );
  await tx.delete(horseWins).where(eq(horseWins.addedBy, id));
  await tx.delete(horses).where(eq(horses.addedBy, id));
}

// The row stays, empty, because the admin record cannot be changed and points at it.
async function emptyTheProfile(tx: Transaction, id: string) {
  await tx
    .update(profiles)
    .set({
      cognitoId: deletedCognitoId(id),
      email: deletedEmail(id),
      fullName: DELETED_NAME,
      status: 'removed',
      photoKey: null,
      updatesSeenAt: null,
      rulesAcceptedAt: null,
      rulesVersion: null,
      deletedAt: new Date(),
    })
    .where(eq(profiles.id, id));
}
