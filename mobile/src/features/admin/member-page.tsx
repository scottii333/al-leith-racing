import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadProblem } from '@/components/ui/load-problem';
import { PageHeader } from '@/components/ui/page-header';
import { pullDownControl } from '@/components/ui/pull-down';
import { AndroidStatusBarStrip } from '@/components/ui/status-bar-strip';
import { size, spacing } from '@/constants/theme';
import type { PullDown } from '@/hooks/use-pull-refresh';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';

import { HeadPlaceholder } from './member-head';
import type { MemberView } from './member-list';

/** The frame of a page about one account. */
export function MemberPage({ children, pull }: { children: ReactNode; pull?: PullDown }) {
  const insets = useSafeAreaInsets();
  const edges = useSafePadding({ top: spacing.sm, side: spacing.md });
  return (
    <>
      <ScrollView
        className="bg-background"
        refreshControl={pullDownControl(pull)}
        contentInsetAdjustmentBehavior="never"
        contentContainerClassName="gap-lg self-center"
        contentContainerStyle={{
          ...edges,
          width: '100%',
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
        }}
      >
        {children}
      </ScrollView>
      <AndroidStatusBarStrip />
    </>
  );
}

/** Back, with a title where the canvas draws one: an account's own page has none. */
export function MemberBackRow({ title }: { title?: string }) {
  const { t } = useTranslation();
  return (
    <PageHeader
      title={title}
      backLabel={t('admin.back')}
      fallback="/members/(account)/admin-members"
    />
  );
}

type MemberWaitingProps = {
  title?: string;
  show: Exclude<MemberView['show'], 'page' | 'not-found'>;
  onRetry: () => Promise<void>;
};

/** A page whose account is not here yet: the shimmer or the problem, always with Back. */
export function MemberWaiting({ title, show, onRetry }: MemberWaitingProps) {
  const { t } = useTranslation();
  return (
    <MemberPage>
      <View className="gap-md">
        <MemberBackRow title={title} />
        {show === 'shimmer' ? <HeadPlaceholder /> : null}
        {show === 'problem' ? (
          <LoadProblem title={t('admin.cantLoadOne')} onRetry={onRetry} />
        ) : null}
      </View>
    </MemberPage>
  );
}
