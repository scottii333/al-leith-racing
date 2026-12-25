import { Platform, RefreshControl, Text } from 'react-native';
import { initialWindowMetrics } from 'react-native-safe-area-context';

import type { PullDown } from '@/hooks/use-pull-refresh';
import { useTranslation } from '@/i18n';

/** Android's round spinner stops below the clock; iPhone places its own. */
const SPINNER_TOP = Platform.OS === 'android' ? initialWindowMetrics?.insets.top : undefined;

/** The phone's own pull-down spinner for a page's `refreshControl`; nothing when the page has none. */
export function pullDownControl(pull: PullDown | undefined) {
  if (!pull) return undefined;
  return (
    <RefreshControl
      refreshing={pull.pulled}
      onRefresh={pull.onRefresh}
      progressViewOffset={SPINNER_TOP}
    />
  );
}

/**
 * The short note under the header when asking our server again failed and the page kept its data.
 * It starts at the page's own edge, in line with the title above it.
 */
export function PullDownNote({ pull }: { pull: PullDown | undefined }) {
  const { t } = useTranslation();
  if (!pull?.failed) return null;
  return <Text className="pt-sm text-caption text-muted">{t('loadProblem.savedNote')}</Text>;
}
