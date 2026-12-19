import { Policy } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';

@Policy()
export class HorseWinPolicy {
  // Decision 0088: only the trainer who added a horse writes its wins, like editing the horse (issue #285).
  // Owners, the admin and a second trainer of the horse only read.
  write(member: Member, horse: { addedBy: string }) {
    return member.role === 'trainer' && horse.addedBy === member.id;
  }
}
