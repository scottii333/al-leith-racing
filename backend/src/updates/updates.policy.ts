import { Policy } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';

const postedBy = (member: Member, update: { trainerId: string }) =>
  member.role === 'trainer' && update.trainerId === member.id;

@Policy()
export class UpdatePolicy {
  // R4: only trainers post, and only as themselves.
  post(member: Member | null) {
    return member?.role === 'trainer';
  }

  // Decision 2: the trainer removes their own update, the system admin any.
  delete(member: Member, update: { trainerId: string }) {
    return member.role === 'system_admin' || postedBy(member, update);
  }

  // Only the trainer who posted changes an update, never the admin (decision 0085).
  edit(member: Member, update: { trainerId: string }) {
    return postedBy(member, update);
  }

  // Issue #296: owners and the admin get the number of new updates; a trainer sees only their own (R3).
  countUnseen(member: Member | null) {
    return member?.role === 'owner' || member?.role === 'system_admin';
  }

  // R5: "Seen by" is shown only to the trainer who posted.
  seeViews(member: Member, update: { trainerId: string }) {
    return postedBy(member, update);
  }
}

@Policy()
export class UpdateCommentPolicy {
  // Decision 2: a member removes their own comment, the system admin any.
  delete(member: Member, comment: { profileId: string }) {
    return member.role === 'system_admin' || comment.profileId === member.id;
  }

  // Issue #287: only the author changes their own words, never the admin.
  edit(member: Member, comment: { profileId: string }) {
    return comment.profileId === member.id;
  }
}
