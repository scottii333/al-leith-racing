import { ConflictException, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, exists, inArray, isNull, type SQL } from 'drizzle-orm';
import { ownTrainerOnly, type Member } from '../auth/member.js';
import type { Database } from '../database/database.js';
import { pgErrorCode, UNIQUE_VIOLATION } from '../database/errors.js';
import {
  horses,
  horseTrainers,
  horseWins,
  profiles,
  wins,
} from '../database/schema/index.js';
import {
  HORSES_PER_DAY,
  refuseAboveDailyLimit,
  withinLastDay,
} from '../notifications/flood-limit.js';
import { notifyOwnersAndAdmin } from '../notifications/notifications.repository.js';
import { horseSlug, type CreateHorse } from './horses.schemas.js';

const horseColumns = {
  id: horses.id,
  slug: horses.slug,
  name: horses.name,
  bredIn: horses.bredIn,
  sex: horses.sex,
  breed: horses.breed,
  foaledYear: horses.foaledYear,
  colour: horses.colour,
  sire: horses.sire,
  dam: horses.dam,
  photoKey: horses.photoKey,
  addedBy: horses.addedBy,
};
export type HorseRow = {
  [K in keyof typeof horseColumns]: (typeof horses.$inferSelect)[K];
};
export type UpdateResult = HorseRow | 'not-found' | 'same-name' | 'has-wins';

// The name (whatever the capitals) and the link are both unique, and two names can make one link, so either means "taken" (R9).
function isSameName(error: unknown): boolean {
  return pgErrorCode(error) === UNIQUE_VIOLATION;
}

// The trainer's own horse, if it was not removed: a removed horse can no longer be edited (decision 0077).
const ownAndShown = (trainerId: string, id: string) =>
  and(
    eq(horses.id, id),
    eq(horses.addedBy, trainerId),
    isNull(horses.deletedAt),
  );

// The most horses one answer holds; the app reads the list as one array, so there is no paging.
export const HORSES_LIST_MAX = 500;

@Injectable()
export class HorsesRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // R3 in the query itself: a trainer's horses are only those they train, so others are simply not found.
  // A removed horse is never shown, to anyone.
  private visibleTo(member: Member): SQL | undefined {
    const trainerId = ownTrainerOnly(member);
    return and(
      isNull(horses.deletedAt),
      trainerId
        ? exists(
            this.db
              .select()
              .from(horseTrainers)
              .where(
                and(
                  eq(horseTrainers.horseId, horses.id),
                  eq(horseTrainers.trainerId, trainerId),
                ),
              ),
          )
        : undefined,
    );
  }

  // One stable is a few hundred horses, so the list comes in one answer; the cap keeps it small if that ever grows.
  list(member: Member): Promise<HorseRow[]> {
    return this.db
      .select(horseColumns)
      .from(horses)
      .where(this.visibleTo(member))
      .orderBy(asc(horses.name))
      .limit(HORSES_LIST_MAX);
  }

  async findBySlug(
    member: Member,
    slug: string,
  ): Promise<HorseRow | undefined> {
    const [row] = await this.db
      .select(horseColumns)
      .from(horses)
      .where(and(eq(horses.slug, slug), this.visibleTo(member)));
    return row;
  }

  async findById(member: Member, id: string): Promise<HorseRow | undefined> {
    const [row] = await this.db
      .select(horseColumns)
      .from(horses)
      .where(and(eq(horses.id, id), this.visibleTo(member)));
    return row;
  }

  trainersOf(horseIds: string[]) {
    if (horseIds.length === 0) return Promise.resolve([]);
    return this.db
      .select({
        horseId: horseTrainers.horseId,
        id: profiles.id,
        fullName: profiles.fullName,
        photoKey: profiles.photoKey,
      })
      .from(horseTrainers)
      .innerJoin(profiles, eq(profiles.id, horseTrainers.trainerId))
      .where(inArray(horseTrainers.horseId, horseIds))
      .orderBy(asc(profiles.fullName), asc(profiles.id));
  }

  // Only the trainer's own, shown horse: any other id changes nothing, so a photo can never land on someone else's horse (OWASP API1).
  async setPhoto(
    trainerId: string,
    id: string,
    photoKey: string | null,
  ): Promise<boolean> {
    const rows = await this.db
      .update(horses)
      .set({ photoKey })
      .where(ownAndShown(trainerId, id))
      .returning({ id: horses.id });
    return rows.length > 0;
  }

  // Insert, then catch the unique error: checking first would let two requests both pass (R9).
  // The horse, its trainer and the owners' and admin's notifications are saved together, or not at all.
  async create(
    member: Member,
    trainerId: string,
    input: CreateHorse,
  ): Promise<HorseRow> {
    try {
      return await this.db.transaction(async (tx) => {
        await refuseAboveDailyLimit(
          tx,
          horses,
          member.id,
          HORSES_PER_DAY,
          'Too many horses added today',
        );
        const slug = horseSlug(input.name);
        // Add, remove and add again must not tell the owners again (T-06).
        const [told] = await tx
          .select({ id: horses.id })
          .from(horses)
          .where(
            and(
              eq(horses.addedBy, member.id),
              eq(horses.slug, slug),
              withinLastDay(horses.createdAt),
            ),
          )
          .limit(1);
        const [horse] = await tx
          .insert(horses)
          .values({ ...input, slug, addedBy: member.id })
          .returning(horseColumns);
        await tx
          .insert(horseTrainers)
          .values({ horseId: horse!.id, trainerId });
        if (!told)
          await notifyOwnersAndAdmin(tx, {
            kind: 'horseAdded',
            horseId: horse!.id,
            actorId: member.id,
          });
        return horse!;
      });
    } catch (error) {
      if (isSameName(error))
        throw new ConflictException('This horse is already in the stable');
      throw error;
    }
  }

  // Only the trainer's own horse is touched, even if a permission check were skipped (OWASP API1).
  // The app sends the whole horse, so a detail left out is cleared; a new name gets a new link.
  async update(
    trainerId: string,
    id: string,
    input: CreateHorse,
  ): Promise<UpdateResult> {
    try {
      return await this.db.transaction(async (tx): Promise<UpdateResult> => {
        // The lock makes a win being added for this horse wait, so it cannot slip in between the check and the change.
        const [current] = await tx
          .select({ name: horses.name })
          .from(horses)
          .where(ownAndShown(trainerId, id))
          .for('update');
        if (!current) return 'not-found';
        // Decision 0077: wins are public facts, so their horse keeps the name the stable published, capitals included.
        // Hidden wins count too, since the admin can bring them back; so do a trainer's own wins in the Record (decision 0088).
        if (input.name !== current.name) {
          const [win] = await tx
            .select({ id: wins.id })
            .from(wins)
            .where(eq(wins.horseId, id))
            .limit(1);
          const [recordWin] = win
            ? []
            : await tx
                .select({ id: horseWins.id })
                .from(horseWins)
                .where(eq(horseWins.horseId, id))
                .limit(1);
          if (win || recordWin) return 'has-wins';
        }
        const [row] = await tx
          .update(horses)
          .set({
            name: input.name,
            slug: horseSlug(input.name),
            bredIn: input.bredIn ?? null,
            sex: input.sex ?? null,
            foaledYear: input.foaledYear ?? null,
            breed: input.breed ?? null,
            colour: input.colour ?? null,
            sire: input.sire ?? null,
            dam: input.dam ?? null,
          })
          .where(ownAndShown(trainerId, id))
          .returning(horseColumns);
        return row ?? 'not-found';
      });
    } catch (error) {
      if (isSameName(error)) return 'same-name';
      throw error;
    }
  }
}
