import { getMember } from '@/lib/data/team';
import type { Session } from '@/lib/session';

/** What a sign-in pass says about a person, or why they cannot come in. */
export type PassResult = { kind: 'member'; session: Session } | { kind: 'no-access' };

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

/**
 * Reads the role, the trainer and the name from a sign-in pass (added by the database, decision
 * 0028). Anything unexpected means no access, so a broken or old pass never opens the members' area.
 */
export function sessionFromClaims(claims: unknown): PassResult {
  if (typeof claims !== 'object' || claims === null) return { kind: 'no-access' };
  const values = claims as Record<string, unknown>;
  const role = values.app_role;
  const fullName = text(values.full_name);
  // The account's id. Not secret: it only tells our own screens who is who.
  const userId = text(values.sub);

  if (role === 'owner' || role === 'system_admin') {
    return { kind: 'member', session: { role, fullName, userId } };
  }
  if (role === 'trainer') {
    // Only a trainer who is really on the team gets in; the key must match one we know.
    const member = getMember(text(values.trainer_key) ?? '');
    return member
      ? { kind: 'member', session: { role, trainerKey: member.key } }
      : { kind: 'no-access' };
  }
  return { kind: 'no-access' };
}
