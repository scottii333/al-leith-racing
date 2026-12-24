import { eq } from 'drizzle-orm';
import type { Transaction } from '../database/database.js';
import { devices } from '../database/schema/index.js';

// What is left to forget at SNS (`PushSender.forgetAll`) once the transaction has committed.
export type ForgottenPhone = { snsEndpoint: string | null };

export const forgetPhones = (
  tx: Transaction,
  profileId: string,
): Promise<ForgottenPhone[]> =>
  tx
    .delete(devices)
    .where(eq(devices.profileId, profileId))
    .returning({ snsEndpoint: devices.snsEndpoint });
