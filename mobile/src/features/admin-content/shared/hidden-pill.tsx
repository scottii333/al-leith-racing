import { Pill } from '@/features/admin/status-pill';
import { useTranslation } from '@/i18n';

/** "Hidden" on a small cream pill: on a list row and at the top of a hidden item's editor. */
export function HiddenPill({ className }: { className?: string }) {
  const { t } = useTranslation();
  return <Pill text={t('adminContent.hidden')} className={className} />;
}
