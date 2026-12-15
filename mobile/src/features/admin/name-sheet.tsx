import { useRouter } from 'expo-router';
import { useState } from 'react';

import { TextField } from '@/components/ui/text-field';
import { useTranslation } from '@/i18n';
import type { Account } from '@/lib/api/members';

import { MemberGate } from './member-gate';
import { checkFullName, NAME_MAX, type NameProblem } from './member-input';
import { sayNeedsServer } from './needs-server';
import { SheetFrame } from './sheet-frame';

/** Correct a member's name (system admin only, rule R13); the name is checked here and again on the server. */
export function NameSheet({ accountId }: { accountId: unknown }) {
  const { t } = useTranslation();
  return (
    <MemberGate accountId={accountId} title={t('admin.nameSheet.title')}>
      {(member) => <NameForm member={member} />}
    </MemberGate>
  );
}

function NameForm({ member }: { member: Account }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [name, setName] = useState(member.fullName);
  const [problem, setProblem] = useState<NameProblem>();
  const save = () => {
    const found = checkFullName(name);
    setProblem(found);
    if (!found) sayNeedsServer(t, () => router.back());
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
