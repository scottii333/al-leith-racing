import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { useTranslation } from '@/i18n';

type MemberNotFoundProps = {
  title: string;
  /** True on a page, which has Back; a sheet has Close. */
  page?: boolean;
};

/** An account that is unknown, or that this admin may not change, on its own sheet or page. */
export function MemberNotFound({ title, page = false }: MemberNotFoundProps) {
  const { t } = useTranslation();
  return (
    <ScreenPlaceholder
      title={title}
      message={t('admin.notFound')}
      back={{
        label: t(page ? 'admin.back' : 'admin.cancel'),
        fallback: '/members/(account)/admin-members',
        sheet: !page,
      }}
    />
  );
}
