import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { useTranslation } from '@/i18n';

export default function AchievementsScreen() {
  const { t } = useTranslation();

  return <ScreenPlaceholder title={t('tabs.achievements')} message={t('common.comingSoon')} />;
}
