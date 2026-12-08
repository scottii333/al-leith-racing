import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, isNull, or, sql } from 'drizzle-orm';
import type { Database } from '../database/database.js';
import { devices } from '../database/schema/index.js';
import type { RegisterDevice } from './devices.schemas.js';

@Injectable()
export class DevicesRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // One row per phone: a member signing in takes it over; a visitor never unlinks a member's phone.
  async register(
    profileId: string | null,
    input: RegisterDevice,
  ): Promise<void> {
    await this.db
      .insert(devices)
      .values({ ...input, profileId })
      .onConflictDoUpdate({
        target: devices.pushToken,
        set: {
          profileId,
          platform: input.platform,
          language: input.language,
          lastSeenAt: sql`now()`,
        },
        setWhere: profileId === null ? isNull(devices.profileId) : undefined,
      });
  }

  // A visitor or another member cannot forget a member's phone; whoever signs in on the phone takes it over at sign-in.
  async unregister(profileId: string | null, pushToken: string): Promise<void> {
    const owner =
      profileId === null
        ? isNull(devices.profileId)
        : or(isNull(devices.profileId), eq(devices.profileId, profileId));
    await this.db
      .delete(devices)
      .where(and(eq(devices.pushToken, pushToken), owner));
  }
}
