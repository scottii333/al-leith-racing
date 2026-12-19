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

  // Issue #285: removing is the same as editing, so one trainer has the say over a horse with two trainers.
  remove(member: Member, horse: { addedBy: string }) {
    return this.update(member, horse);
  }

  // Decision 0089: the horse's one photo is the adding trainer's to change, like the rest of the horse.
  photo(member: Member, horse: { addedBy: string }) {
    return this.update(member, horse);
  }
}
