import { Policy } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';

@Policy()
export class HorsePolicy {
  // Only trainers add horses (database.md, section 4); owners and the admin read them.
  create(member: Member | null) {
    return member?.role === 'trainer';
  }

  // Issue #285: only the trainer who added a horse edits it, so a horse with two trainers has one say over it.
  update(member: Member, horse: { addedBy: string }) {
    return member.role === 'trainer' && horse.addedBy === member.id;
  }
}
