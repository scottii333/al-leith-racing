import { Policy } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';

@Policy()
export class HorsePolicy {
  // Only trainers add horses (database.md, section 4); owners and the admin read them.
  create(member: Member | null) {
    return member?.role === 'trainer';
  }
}
