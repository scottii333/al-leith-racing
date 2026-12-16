import { Policy } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';

export type ReportTarget =
  | { kind: 'update'; trainerId: string; postedBy: string }
  | { kind: 'comment'; authorId: string }
  | { kind: 'member'; profileId: string };

@Policy()
export class ReportPolicy {
  // Decision 0075: owners and trainers report; the system admin acts on reports instead.
  create(member: Member | null) {
    return member?.role === 'owner' || member?.role === 'trainer';
  }

  // Nobody reports their own things, and only owners report an update (a trainer sees only their own, R3).
  report(member: Member, target: ReportTarget) {
    if (!this.create(member)) return false;
    switch (target.kind) {
      case 'update':
        return (
          member.role === 'owner' &&
          target.trainerId !== member.id &&
          target.postedBy !== member.id
        );
      case 'comment':
        return target.authorId !== member.id;
      case 'member':
        return target.profileId !== member.id;
    }
  }
}
