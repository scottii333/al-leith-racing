import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { TextField } from '@/components/ui/text-field';
import { useTranslation } from '@/i18n';

import { checkFullName, NAME_MAX, type NameProblem } from './member-input';
import { findAdminMember } from './member-list';
import { sayNeedsServer } from './needs-server';
import { LockNote, SheetFrame } from './sheet-frame';
import { useMemberName } from './use-member-name';

/** Correct a member's name (system admin only, rule R13); the name is checked here and again on the server. */
export function NameSheet({ memberKey }: { memberKey: unknown }) {
  const { t } = useTranslation();
  const router = useRouter();
  const member = findAdminMember(memberKey);
  const current = useMemberName();
  const [name, setName] = useState(member ? current(member) : '');
  const [problem, setProblem] = useState<NameProblem>();
  if (!member)
    return <ScreenPlaceholder title={t('admin.nameSheet.title')} message={t('admin.notFound')} />;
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
      <Text className="px-xs text-caption text-muted">{t('admin.nameSheet.help')}</Text>
      <LockNote text={t('admin.nameSheet.note')} />
    </SheetFrame>
  );
}
