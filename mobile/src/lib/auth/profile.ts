import { getMember } from '@/lib/data/team';
import type { Session } from '@/lib/session';

/** What our API's `GET /me` says about a person, or why they cannot come in. */
export type ProfileResult =
  { kind: 'member'; session: Session; profileId: string } | { kind: 'no-access' };

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function record(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : undefined;
}

/**
 * Builds the session from our API's answer to `GET /me` (decision 0050): the role comes from our
 * database, not from the pass. Anything unexpected means no access, so a broken answer never opens
 * the members' area.
 */
export function sessionFromProfile(profile: unknown): ProfileResult {
  const values = record(profile);
  if (!values || values.status === 'removed') return { kind: 'no-access' };
  const role = values.role;
  // Our profile id. Not secret: it only tells our own screens who is who.
  const userId = text(values.id);
  if (!userId) return { kind: 'no-access' };

  if (role === 'owner' || role === 'system_admin') {
    return {
      kind: 'member',
      session: { role, fullName: text(values.fullName), userId },
      profileId: userId,
    };
  }
  if (role === 'trainer') {
    // Only a trainer who is really on the team gets in; the slug must match one we know.
    const member = getMember(text(record(values.trainer)?.slug) ?? '');
    return member
      ? { kind: 'member', session: { role, trainerKey: member.key }, profileId: userId }
      : { kind: 'no-access' };
  }
  return { kind: 'no-access' };
}
