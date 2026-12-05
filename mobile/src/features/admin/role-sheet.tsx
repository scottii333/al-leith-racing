import { useRouter } from 'expo-router';
import { useState } from 'react';

import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { useTranslation } from '@/i18n';
import type { TeamKey } from '@/lib/data/team';

import { checkTrainerLink, type InviteRole } from './member-input';
import { findAdminMember, isSelf } from './member-list';
import { sayNeedsServer } from './needs-server';
import { RoleFields } from './role-fields';
import { LockNote, SheetFrame } from './sheet-frame';
import { useMemberName } from './use-member-name';

/** Change a member's role (system admin only). Never the admin's own, so they cannot lock themselves out. */
export function RoleSheet({ memberKey }: { memberKey: unknown }) {
  const { t } = useTranslation();
  const router = useRouter();
  const found = findAdminMember(memberKey);
  const member = found && !isSelf(found) ? found : undefined;
  const nameOf = useMemberName();
  const [role, setRole] = useState<InviteRole>('trainer');
  const [trainer, setTrainer] = useState<TeamKey | undefined>(
    member?.key === 'me' ? undefined : member?.key,
  );
  const [missing, setMissing] = useState(false);
  if (!member)
    return <ScreenPlaceholder title={t('admin.roleSheet.title')} message={t('admin.notFound')} />;
  const save = () => {
    const problem = checkTrainerLink(role, trainer);
    setMissing(problem !== undefined);
    if (!problem) sayNeedsServer(t, () => router.back());
  };
  return (
    <SheetFrame
      title={t('admin.roleSheet.title')}
      cancel={t('admin.cancel')}
      onCancel={() => router.back()}
      action={t('admin.save')}
      onAction={save}
    >
      <RoleFields
        role={role}
        trainer={trainer}
        onRole={setRole}
        onTrainer={setTrainer}
        trainerError={missing ? t('admin.errors.trainerMissing') : undefined}
      />
      <LockNote text={t('admin.roleSheet.note', { name: nameOf(member) })} />
    </SheetFrame>
  );
}
