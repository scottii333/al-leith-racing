import { photoLink } from '@/lib/photo-url';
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

  // Every role is an account of its own; a trainer needs no place on the Team page (decision 0063).
  if (role === 'owner' || role === 'system_admin' || role === 'trainer') {
    return {
      kind: 'member',
      // Only a clear yes asks for the rules: a server without them must not lock everyone out.
      session: {
        role,
        fullName: text(values.fullName),
        photoUrl: photoLink(values.photoUrl),
        userId,
        rulesToAccept: values.rulesToAccept === true,
      },
      profileId: userId,
    };
  }
  return { kind: 'no-access' };
}
