import { and, eq, isNull, type SQL } from 'drizzle-orm';
import { ownTrainerOnly, type Member } from '../auth/member.js';
import { updates } from '../database/schema/index.js';

// R3 in the query itself: another trainer's update is simply not found, and a removed one is never shown.
// An update of a removed horse stays (decision 0091), so the horse is not asked about here.
export function updateVisibleTo(member: Member): SQL | undefined {
  const own = ownTrainerOnly(member);
  return and(
    isNull(updates.deletedAt),
    own ? eq(updates.trainerId, own) : undefined,
  );
}
