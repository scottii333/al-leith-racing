import type { Account } from '@/lib/api/members';
import { type RenameResult, renameMember } from '@/lib/api/rename-member';

import { tidyName } from './member-input';

type Rename = (id: string, fullName: string) => Promise<RenameResult>;

/**
 * Saves the tidy name; a name that did not change is not sent and comes back as unchanged. Call only
 * after `checkFullName` found no problem.
 */
export function saveName(
  { member, name }: { member: Account; name: string },
  rename: Rename = renameMember,
): Promise<RenameResult | 'unchanged'> {
  const fullName = tidyName(name);
  if (fullName === member.fullName) return Promise.resolve('unchanged');
  return rename(member.id, fullName);
}
