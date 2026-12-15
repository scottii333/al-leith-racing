import { useRouter } from 'expo-router';
import { useState } from 'react';

import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { useTranslation } from '@/i18n';
import type { Account } from '@/lib/api/members';
import { useSession } from '@/lib/session';

import { MemberGate } from './member-gate';
import type { InviteRole } from './member-input';
import { mayChange } from './member-list';
import { sayNeedsServer } from './needs-server';
import { RoleFields } from './role-fields';
import { LockNote, SheetFrame } from './sheet-frame';

/** Change a member's role (system admin only). Never the admin's own, so they cannot lock themselves out. */
export function RoleSheet({ accountId }: { accountId: unknown }) {
  const { t } = useTranslation();
  const session = useSession();
  const title = t('admin.roleSheet.title');
  return (
    <MemberGate accountId={accountId} title={title}>
      {(member) =>
        mayChange(member, session) ? (
          <RoleForm member={member} />
        ) : (
          <ScreenPlaceholder title={title} message={t('admin.notFound')} />
        )
      }
    </MemberGate>
  );
}

function RoleForm({ member }: { member: Account }) {
  const { t } = useTranslation();
  const router = useRouter();
  // mayChange lets only owners and trainers through, so the role is always one of the two.
  const [role, setRole] = useState<InviteRole>(member.role === 'owner' ? 'owner' : 'trainer');
  const save = () => sayNeedsServer(t, () => router.back());
  return (
    <SheetFrame
      title={t('admin.roleSheet.title')}
      cancel={t('admin.cancel')}
      onCancel={() => router.back()}
      action={t('admin.save')}
      onAction={save}
    >
      <RoleFields role={role} onRole={setRole} />
      <LockNote text={t('admin.roleSheet.note', { name: member.fullName })} />
    </SheetFrame>
  );
}
