import type { Href } from 'expo-router';
import { ScrollView, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadProblem } from '@/components/ui/load-problem';
import { PageHeader } from '@/components/ui/page-header';
import { pullDownControl } from '@/components/ui/pull-down';
import { AndroidStatusBarStrip } from '@/components/ui/status-bar-strip';
import { size, spacing } from '@/constants/theme';
import { SettingsGroup, SettingsRow } from '@/features/settings/settings-rows';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { useContentCounts } from '@/lib/api/admin-content-counts';
import { loadState } from '@/lib/api/load-state';

import { contentHomeRows } from './content-home-rows';

/**
 * Account › Admin › Content (system admin only): Trainers, Horses, Wins and Stable numbers, each
 * with how many there are. The counts come from our server's admin lists, so while they cannot be
 * read the page says so and shows no rows rather than a wrong number.
 */
export function ContentHomeScreen() {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  const insets = useSafeAreaInsets();
  const edges = useSafePadding({ top: spacing.sm, side: spacing.md });
  const server = useContentCounts();
  const slow = useSlowWait(server.waiting);
  const state = loadState({ loaded: server.counts !== undefined, slow, failed: server.failed });
  const pull = usePullRefresh(server.reload, false);

  return (
    <>
      <ScrollView
        className="bg-background"
        contentInsetAdjustmentBehavior="never"
        contentContainerClassName="gap-lg self-center"
        contentContainerStyle={{
          ...edges,
          width: '100%',
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
        }}
        refreshControl={pullDownControl(state === 'ready' ? pull : undefined)}
      >
        <PageHeader
          title={t('adminContent.title')}
          backLabel={t('admin.back')}
          fallback="/members/(account)/account"
        />
        {state === 'problem' ? (
          <LoadProblem title={t('adminContent.cantLoad')} onRetry={server.reload} />
        ) : (
          <>
            {state === 'ready' && server.failed ? (
              <Text className="px-xs text-caption text-muted">{t('loadProblem.savedNote')}</Text>
            ) : null}
            <SettingsGroup>
              {contentHomeRows(server.counts).map((row) => (
                <SettingsRow
                  key={row.key}
                  label={t(row.label)}
                  icon={row.icon}
                  value={row.count}
                  valueShape={state === 'shimmer'}
                  // The four screens come with the next slices, so their routes are not typed yet. Drop the cast then.
                  onPress={() => openScreen(row.href as Href)}
                />
              ))}
            </SettingsGroup>
          </>
        )}
      </ScrollView>
      <AndroidStatusBarStrip />
    </>
  );
}
