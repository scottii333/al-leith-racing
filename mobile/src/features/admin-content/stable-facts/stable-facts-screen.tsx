import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { LoadProblem } from '@/components/ui/load-problem';
import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { SheetFrame } from '@/features/admin/sheet-frame';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { useStableFacts } from '@/lib/api/admin-content-stable';
import { loadState } from '@/lib/api/load-state';

import { StableEditor } from './stable-editor';

/** How many rows each of the three boxes and the date has, so the shapes are as tall as the real ones. */
const SHAPE_ROWS = [4, 4, 3, 1];

/** The shapes of the three boxes and the date while the numbers load. */
function StableShapes() {
  return (
    <Skeleton>
      <View className="gap-lg">
        {SHAPE_ROWS.map((rows, group) => (
          <View key={group} className="gap-xs">
            <SkeletonBlock className="h-compact w-1/4 rounded-full" />
            <View className="gap-hair overflow-hidden rounded-card">
              {Array.from({ length: rows }, (_, row) => (
                <SkeletonBlock key={row} className="h-xxl" />
              ))}
            </View>
          </View>
        ))}
      </View>
    </Skeleton>
  );
}

/**
 * Account › Admin › Content › Stable numbers (system admin only). The figures come from our
 * server; while they cannot be read the sheet says so, never a made-up number.
 */
export function StableFactsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const server = useStableFacts();
  const slow = useSlowWait(server.waiting);
  const state = loadState({ loaded: server.facts !== undefined, slow, failed: server.failed });

  // A new version starts the editor over, so "Reload" after a conflict shows what is saved now.
  if (server.facts) {
    return <StableEditor key={server.facts.version} facts={server.facts} reload={server.reload} />;
  }
  return (
    <SheetFrame
      title={t('adminContent.stable.title')}
      cancel={t('admin.cancel')}
      onCancel={() => router.back()}
      action={t('admin.save')}
      onAction={() => undefined}
      actionOff
    >
      {state === 'problem' ? (
        <LoadProblem title={t('adminContent.stable.cantLoad')} onRetry={server.reload} />
      ) : null}
      {state === 'shimmer' ? <StableShapes /> : null}
    </SheetFrame>
  );
}
