import { useRouter } from 'expo-router';
import { useState } from 'react';

import { ErrorText } from '@/components/ui/error-text';
import { SaveProblemText } from '@/components/ui/save-problem-text';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { TextField } from '@/components/ui/text-field';
import { useClosePage } from '@/hooks/use-close-page';
import { useTranslation } from '@/i18n';
import type { Account } from '@/lib/api/members';
import { type RenameResult, useRenameMember } from '@/lib/api/rename-member';
import { useSession } from '@/lib/session';
import { showToast } from '@/lib/toast';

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
          <ScreenPlaceholder
            title={title}
            message={t('admin.notFound')}
            back={{
              label: t('admin.cancel'),
              fallback: '/members/(account)/admin-members',
              sheet: true,
            }}
          />
        )
      }
    </MemberGate>
  );
}

function NameForm({ member }: { member: Account }) {
  const { t } = useTranslation();
  const router = useRouter();
  const close = useClosePage('admin-members');
  const [name, setName] = useState(member.fullName);
  const [problem, setProblem] = useState<NameProblem>();
  const [saveProblem, setSaveProblem] = useState<Exclude<RenameResult, 'saved'>>();
  const rename = useRenameMember();
  const edit = (text: string) => {
    setName(text);
    setProblem(undefined);
    setSaveProblem(undefined);
  };
  // Returns the saving, so Save shows its spinner and ignores taps until it ends.
  const save = async () => {
    const found = checkFullName(name);
    setProblem(found);
    setSaveProblem(undefined);
    if (found) return;
    const result = await saveName({ member, name }, rename);
    if (result !== 'saved' && result !== 'unchanged') return setSaveProblem(result);
    close();
    if (result === 'saved') showToast(t('admin.nameSheet.saved'));
  };
  return (
    <SheetFrame
      title={t('admin.nameSheet.title')}
      cancel={t('admin.cancel')}
      onCancel={() => router.back()}
      action={t('admin.save')}
      onAction={save}
    >
      {saveProblem === 'not-found' ? (
        <ErrorText text={t('admin.notFound')} />
      ) : (
        <SaveProblemText problem={saveProblem} />
      )}
      <TextField
        label={t('admin.nameSheet.label')}
        value={name}
        onChangeText={edit}
        maxLength={NAME_MAX}
        autoCapitalize="words"
        autoCorrect={false}
        autoComplete="off"
        error={problem ? t(`admin.errors.${problem}`) : undefined}
      />
    </SheetFrame>
  );
}
