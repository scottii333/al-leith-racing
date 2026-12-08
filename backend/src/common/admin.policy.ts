import { Policy } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';

@Policy()
export class AdminPolicy {
  // Decision 1: only the system admin adds or removes the club's public facts (wins, race days).
  manage(member: Member | null) {
    return member?.role === 'system_admin';
  }
}
