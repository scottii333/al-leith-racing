import { useRouter } from 'expo-router';
import { useState } from 'react';

import { TextField } from '@/components/ui/text-field';
import { SettingsGroup, SettingsSwitchRow } from '@/features/settings/settings-rows';
import { useClosePage } from '@/hooks/use-close-page';
import { useNextField } from '@/hooks/use-next-field';
import { useTranslation } from '@/i18n';
import { useInviteMember } from '@/lib/api/invite-member';

import {
  checkInvite,
  EMAIL_MAX,
  type InviteForm,
  type InviteProblem,
  NAME_MAX,
} from './member-input';
import { RoleFields } from './role-fields';
import { sendInvite } from './send-invite';
import { SheetFrame } from './sheet-frame';

/** Invite a member (system admin only, rule R14): the only way anyone gets an account (decision 0060). */
export function InviteSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const close = useClosePage('admin-members');
  const [form, setForm] = useState<InviteForm>({
    name: '',
    email: '',
    role: 'trainer',
    isReview: false,
  });
  const [problems, setProblems] = useState<InviteProblem[]>([]);
  const field = useNextField(2);
  const invite = useInviteMember();
  const set = (change: Partial<InviteForm>) => setForm((before) => ({ ...before, ...change }));
  const error = (...kinds: InviteProblem[]) => {
    const found = problems.find((problem) => kinds.includes(problem));
    return found ? t(`admin.errors.${found}`) : undefined;
  };
  // Returns the sending, so the Send button shows its spinner and ignores taps until it ends.
  const send = () => {
    const found = checkInvite(form);
    setProblems(found);
    return found.length === 0 ? sendInvite(t, form, close, invite) : undefined;
  };
  return (
    <SheetFrame
      title={t('admin.inviteSheet.title')}
      cancel={t('admin.cancel')}
      onCancel={() => router.back()}
      action={t('admin.inviteSheet.send')}
      onAction={send}
    >
      <TextField
        label={t('admin.fields.name')}
        value={form.name}
        onChangeText={(name) => set({ name })}
        maxLength={NAME_MAX}
        autoCapitalize="words"
        autoCorrect={false}
        autoComplete="off"
        {...field(0)}
        error={error('nameMissing', 'nameInitials', 'nameLetters', 'nameLong')}
      />
      <TextField
        direction="ltr"
        label={t('admin.fields.email')}
        value={form.email}
        onChangeText={(email) => set({ email })}
        maxLength={EMAIL_MAX}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        {...field(1)}
        error={error('emailMissing', 'emailWrong')}
      />
      <RoleFields role={form.role} onRole={(role) => set({ role })} />
      <SettingsGroup>
        <SettingsSwitchRow
          label={t('admin.reviewAccount')}
          icon="shield"
          value={form.isReview}
          onChange={(isReview) => set({ isReview })}
        />
      </SettingsGroup>
    </SheetFrame>
  );
}
