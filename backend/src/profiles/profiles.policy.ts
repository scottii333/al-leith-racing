import { Policy } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';

export type AccountTarget = { id: string; role: string };

@Policy()
export class ProfilePolicy {
  // The admin never changes their own account or another admin's, so nobody can lock the system admin out.
  manage(member: Member, target: AccountTarget) {
    return (
      member.role === 'system_admin' &&
      target.id !== member.id &&
      target.role !== 'system_admin'
    );
  }

  // R3: owners and the admin see every trainer; a trainer sees only their own things, so not the list.
  listTrainers(member: Member | null) {
    return member?.role === 'owner' || member?.role === 'system_admin';
  }
}
