import { GlassPill } from '@/components/ui/glass-pill';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useTranslation } from '@/i18n';

/** Opens the public Home on top of the members' area, so a signed-in person can see what visitors see. */
export function PublicPagesButton() {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  return (
    <GlassPill
      label={t('members.publicPages')}
      icon="globe"
      onPress={() => openScreen('/home')}
      testID="members-public-pages"
    />
  );
}
