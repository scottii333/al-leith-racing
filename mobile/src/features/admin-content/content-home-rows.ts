import type { IconName } from '@/components/ui/icon';
import type { MessageKey } from '@/i18n';
import type { ContentCounts } from '@/lib/api/admin-content-counts';

/** The four things the admin manages, in the order the canvas draws them, and the screen each one opens. */
export const CONTENT_ROWS = [
  {
    key: 'trainers',
    icon: 'user-circle',
    href: '/members/admin-content-trainers',
    label: 'adminContent.rows.trainers',
  },
  {
    key: 'horses',
    icon: 'horse',
    href: '/members/admin-content-horses',
    label: 'adminContent.rows.horses',
  },
  {
    key: 'wins',
    icon: 'trophy',
    href: '/members/admin-content-wins',
    label: 'adminContent.rows.wins',
  },
  {
    key: 'stable',
    icon: 'chart-bar',
    href: '/members/admin-content-stable',
    label: 'adminContent.rows.stable',
  },
] as const satisfies readonly {
  key: keyof ContentCounts;
  icon: IconName;
  href: string;
  label: MessageKey;
}[];

/** One row of the Content page: its count in words, or nothing until the count is known. */
export type ContentHomeRow = (typeof CONTENT_ROWS)[number] & { count: string | undefined };

/** The rows with their counts, or without them while the counts are loading. */
export function contentHomeRows(counts: ContentCounts | undefined): ContentHomeRow[] {
  return CONTENT_ROWS.map((row) => ({
    ...row,
    count: counts ? String(counts[row.key]) : undefined,
  }));
}
