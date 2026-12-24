import { and, isNull, type SQL } from 'drizzle-orm';
import type { Member } from '../auth/member.js';
import { trainersThingSeenBy } from '../auth/member-visibility.js';
import { updates } from '../database/schema/index.js';

// R3 and R38 in the query itself: another trainer's or group's update is simply not found, and a removed one is never shown.
// An update of a removed horse stays (decision 0091), so the horse is not asked about here.
export function updateVisibleTo(member: Member): SQL | undefined {
  return and(
    isNull(updates.deletedAt),
    trainersThingSeenBy(member, updates.trainerId),
  );
}
