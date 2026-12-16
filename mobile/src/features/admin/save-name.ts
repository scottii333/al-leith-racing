import type { Account } from '@/lib/api/members';
import { type RenameResult, renameMember } from '@/lib/api/rename-member';

import { tidyName } from './member-input';

type Rename = (id: string, fullName: string) => Promise<RenameResult>;

/**
 * Saves the tidy name; a name that did not change counts as saved without asking our server. Call
 * only after `checkFullName` found no problem.
 */
export function saveName(
  { member, name }: { member: Account; name: string },
  rename: Rename = renameMember,
): Promise<RenameResult> {
  const fullName = tidyName(name);
  if (fullName === member.fullName) return Promise.resolve('saved');
  return rename(member.id, fullName);
}
