import { useRouter } from 'expo-router';
import { useState } from 'react';

import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { TextField } from '@/components/ui/text-field';
import { useTranslation } from '@/i18n';
import type { Account } from '@/lib/api/members';
import { useRenameMember } from '@/lib/api/rename-member';
import { useSession } from '@/lib/session';

import { MemberGate } from './member-gate';
import { checkFullName, NAME_MAX, type NameProblem } from './member-input';
import { mayChange } from './member-list';
import { saveName } from './save-name';
import { SheetFrame } from './sheet-frame';

/**
 * Correct a member's name (system admin only, rule R13); checked here and again on the server.
 * Never the admin's own, another admin's or a removed account's, which our server refuses.
 */
export function NameSheet({ accountId }: { accountId: unknown }) {
  const { t } = useTranslation();
  const session = useSession();
  const title = t('admin.nameSheet.title');
  return (
    <MemberGate accountId={accountId} title={title}>
      {(member) =>
        mayChange(member, session) ? (
          <NameForm member={member} />
        ) : (
          <ScreenPlaceholder title={title} message={t('admin.notFound')} />
        )
      }
    </MemberGate>
  );
}

function NameForm({ member }: { member: Account }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [name, setName] = useState(member.fullName);
  const [problem, setProblem] = useState<NameProblem>();
  const rename = useRenameMember();
  // Returns the saving, so Save shows its spinner and ignores taps until it ends.
  const save = () => {
    const found = checkFullName(name);
    setProblem(found);
    return found ? undefined : saveName(t, { member, name }, () => router.back(), rename);
  };
  return (
    <SheetFrame
      title={t('admin.nameSheet.title')}
      cancel={t('admin.cancel')}
      onCancel={() => router.back()}
      action={t('admin.save')}
      onAction={save}
    >
      <TextField
        label={t('admin.nameSheet.label')}
        value={name}
        onChangeText={setName}
        maxLength={NAME_MAX}
        autoCapitalize="words"
        autoCorrect={false}
        autoComplete="off"
        error={problem ? t(`admin.errors.${problem}`) : undefined}
      />
    </SheetFrame>
  );
}
