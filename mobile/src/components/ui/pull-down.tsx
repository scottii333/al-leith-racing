import { RefreshControl, Text } from 'react-native';

import type { PullDown } from '@/hooks/use-pull-refresh';
import { useTranslation } from '@/i18n';

/** The phone's own pull-down spinner for a page's `refreshControl`; nothing when the page has none. */
export function pullDownControl(pull: PullDown | undefined) {
  if (!pull) return undefined;
  return <RefreshControl refreshing={pull.pulled} onRefresh={pull.onRefresh} />;
}

/**
 * The short note under the header when asking our server again failed and the page kept its data.
 * It starts at the page's own edge; `flush` drops its small space above, for a page that spaces it.
 */
export function PullDownNote({
  pull,
  flush = false,
}: {
  pull: PullDown | undefined;
  flush?: boolean;
}) {
  const { t } = useTranslation();
  if (!pull?.failed) return null;
  const above = flush ? '' : 'pt-sm ';
  return <Text className={`${above}text-caption text-muted`}>{t('loadProblem.savedNote')}</Text>;
}
