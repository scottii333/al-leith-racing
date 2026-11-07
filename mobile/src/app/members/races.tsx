import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { useTranslation } from '@/i18n';

/** Members' Races tab. A temporary page until its screen is designed and built. */
export default function MembersRacesRoute() {
  const { t } = useTranslation();
  return <ScreenPlaceholder title={t('members.tabs.races')} message={t('members.soon')} />;
}
