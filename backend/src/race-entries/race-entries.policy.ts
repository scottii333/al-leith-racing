import { Policy } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';

@Policy()
export class RaceEntryPolicy {
  // R7: only trainers add races.
  create(member: Member | null) {
    return member?.role === 'trainer';
  }

  // Decision 2: a trainer removes only their own race entry.
  delete(member: Member, entry: { trainerId: string }) {
    return member.role === 'trainer' && entry.trainerId === member.id;
  }

  // Issue #284: a trainer edits only their own race entry, like removing it.
  update(member: Member, entry: { trainerId: string }) {
    return this.delete(member, entry);
  }
}
