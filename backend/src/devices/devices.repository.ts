import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq, sql } from 'drizzle-orm';
import type { Database } from '../database/database.js';
import { devices } from '../database/schema/index.js';
import type { RegisterDevice } from './devices.schemas.js';

@Injectable()
export class DevicesRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // One row per phone: registering again updates who is signed in on it and its language.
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
      });
  }

  async unregister(pushToken: string): Promise<void> {
    await this.db.delete(devices).where(eq(devices.pushToken, pushToken));
  }
}
