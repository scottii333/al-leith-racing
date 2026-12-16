import { Alert } from 'react-native';

import type { useTranslation } from '@/i18n';
import type { Account } from '@/lib/api/members';
import { type RenameResult, renameMember } from '@/lib/api/rename-member';

import { tidyName } from './member-input';

type T = ReturnType<typeof useTranslation>['t'];
type Rename = (id: string, fullName: string) => Promise<RenameResult>;

/** Which words explain a name that was not saved. */
export function renameFailureKey(result: Exclude<RenameResult, 'saved'>) {
  const keys = {
    'not-found': 'admin.notFound',
    refused: 'admin.saveErrors.refused',
    'signed-out': 'admin.serverErrors.signedOut',
    network: 'admin.serverErrors.network',
    unavailable: 'admin.serverErrors.unavailable',
  } as const;
  return keys[result];
}

/**
 * Saves the tidy name, then closes the sheet; a name that did not change is not sent. Call only
 * after `checkFullName` found no problem.
 */
export async function saveName(
  t: T,
  { member, name }: { member: Account; name: string },
  done: () => void,
  rename: Rename = renameMember,
): Promise<void> {
  const fullName = tidyName(name);
  if (fullName === member.fullName) return done();
  const result = await rename(member.id, fullName);
  if (result === 'saved') return done();
  // A gone account cannot be corrected later, so its message closes the sheet too.
  const after = result === 'not-found' ? done : undefined;
  Alert.alert(t(renameFailureKey(result)), undefined, [{ text: t('admin.ok'), onPress: after }]);
}
