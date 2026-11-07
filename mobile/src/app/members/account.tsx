import { useRouter } from 'expo-router';

import { Button } from '@/components/ui/button';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { useTranslation } from '@/i18n';

/** Members' Account tab. For now only Sign out, which returns to the public app. */
export default function MembersAccountRoute() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <ScreenPlaceholder title={t('members.tabs.account')} message={t('members.soon')}>
      <Button
        title={t('members.signOut')}
        variant="secondary"
        onPress={() => router.replace('/home')}
      />
    </ScreenPlaceholder>
  );
}
