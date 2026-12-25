import { eq, sql, type SQL, type SQLWrapper } from 'drizzle-orm';
import { profiles } from '../database/schema/index.js';
import { ownTrainerOnly, type Member } from './member.js';

// Every query that shows, counts or changes something a person made asks one of the rules here, with the column that holds that person's account id.
// test/review-group-addresses.e2e-spec.ts fails when a new address forgets them.

// R38: review accounts and members never meet, in either direction; the system admin sees both.
export function madeInGroupOf(member: Member, maker: SQLWrapper): SQL {
  if (member.role === 'system_admin') return sql`true`;
  return sql`exists (select 1 from ${profiles} as maker where maker.id = ${maker} and maker.is_review = ${member.isReview})`;
}

// R3 on top of it: a trainer sees only their own horses, races and updates.
export function trainersThingSeenBy(member: Member, trainer: SQLWrapper): SQL {
  const own = ownTrainerOnly(member);
  return own ? eq(trainer, own) : madeInGroupOf(member, trainer);
}

// R38 for a notification: the account being read from `profiles` is in the same group as the person who acted.
export function inGroupOfAccount(accountId: string): SQL {
  return sql`${profiles.isReview} = (select actor.is_review from ${profiles} as actor where actor.id = ${accountId})`;
}
