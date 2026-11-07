import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { useTranslation } from '@/i18n';

/** Members' Horses tab. A temporary page until its screen is designed and built. */
export default function MembersHorsesRoute() {
  const { t } = useTranslation();
  return <ScreenPlaceholder title={t('members.tabs.horses')} message={t('members.soon')} />;
}
