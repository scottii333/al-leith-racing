import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { useTranslation } from '@/i18n';

export default function TeamScreen() {
  const { t } = useTranslation();

  return <ScreenPlaceholder title={t('tabs.team')} message={t('common.comingSoon')} />;
}
