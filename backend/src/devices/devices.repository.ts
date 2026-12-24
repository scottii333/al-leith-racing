import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, isNull, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../database/database.js';
import { devices } from '../database/schema/index.js';
import type { RegisterDevice } from './devices.schemas.js';

@Injectable()
export class DevicesRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // One row per phone. A phone that has a key changes hands only with that key; an older app without one keeps the old rule.
  async register(
    profileId: string | null,
    input: Omit<RegisterDevice, 'installKey'>,
    installKeyHash: string | undefined,
  ): Promise<void> {
    await this.db
      .insert(devices)
      .values({ ...input, profileId, installKeyHash })
      .onConflictDoUpdate({
        target: devices.pushToken,
        set: {
          profileId,
          installKeyHash,
          platform: input.platform,
          language: input.language,
          lastSeenAt: sql`now()`,
        },
        // A sign-in may claim any phone without a key; a visitor only one that nobody is signed in on.
        setWhere: mayChange(
          profileId,
          installKeyHash,
          profileId === null
            ? and(isNull(devices.installKeyHash), isNull(devices.profileId))
            : isNull(devices.installKeyHash),
        ),
      });
  }

  async unregister(
    profileId: string | null,
    pushToken: string,
    installKeyHash: string | undefined,
  ): Promise<{ snsEndpoint: string | null }[]> {
    return this.db
      .delete(devices)
      .where(
        and(
          eq(devices.pushToken, pushToken),
          // Forgetting never reaches another member's phone, key or no key.
          mayChange(
            profileId,
            installKeyHash,
            and(isNull(devices.installKeyHash), isNull(devices.profileId)),
          ),
        ),
      )
      .returning({ snsEndpoint: devices.snsEndpoint });
  }
}

/**
 * Which rows a request may rewrite or forget: the phone's own key is enough, even signed out, and a
 * member may always change their own. `keyless` says what an older app, which sends no key, may touch.
 */
function mayChange(
  profileId: string | null,
  installKeyHash: string | undefined,
  keyless: SQL | undefined,
): SQL | undefined {
  return or(
    installKeyHash === undefined
      ? undefined
      : eq(devices.installKeyHash, installKeyHash),
    profileId === null ? undefined : eq(devices.profileId, profileId),
    keyless,
  );
}
