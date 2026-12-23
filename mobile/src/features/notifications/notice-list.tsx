import type { Href } from 'expo-router';
import type { ReactNode } from 'react';
import { SectionList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Eyebrow } from '@/components/ui/eyebrow';
import { EmptyBlock } from '@/components/ui/empty-block';
import { PageHeader } from '@/components/ui/page-header';
import { pullDownControl, PullDownNote } from '@/components/ui/pull-down';
import { AndroidStatusBarStrip } from '@/components/ui/status-bar-strip';
import { size, spacing } from '@/constants/theme';
import type { PullDown } from '@/hooks/use-pull-refresh';
import { useTranslation } from '@/i18n';

import { COLUMN, type Line, NoticeRow, useColumnPadding } from './notice-row';

export type NoticeListProps = {
  lines: Line[];
  fallback: Href;
  onOpen?: (line: Line) => void;
  /** Only for the member's list: the pull-down spinner, and whether the last asking failed. */
  pull?: PullDown;
  /** Shown in place of the list while it loads or when it could not load. */
  children?: ReactNode;
  /** Sits under the page title, above the list. */
  header?: ReactNode;
};

export function NoticeList({ lines, fallback, onOpen, pull, children, header }: NoticeListProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const column = useColumnPadding();
  const sections = [
    { title: t('notifications.new'), data: lines.filter((line) => line.unread) },
    { title: t('notifications.earlier'), data: lines.filter((line) => !line.unread) },
  ].filter((section) => section.data.length > 0);

  return (
    <>
      <SectionList
        className="bg-background"
        sections={sections}
        keyExtractor={(line) => line.key}
        renderItem={({ item }) => <NoticeRow line={item} onOpen={() => onOpen?.(item)} />}
        renderSectionHeader={({ section }) => (
          <Eyebrow
            accessibilityRole="header"
            className={`${COLUMN} bg-background pb-xs pt-md text-eyebrow text-muted`}
            style={column}
          >
            {section.title}
          </Eyebrow>
        )}
        refreshControl={pullDownControl(pull)}
        ListHeaderComponent={
          <View className={COLUMN} style={column}>
            <PageHeader
              title={t('notifications.title')}
              backLabel={t('notifications.back')}
              fallback={fallback}
            />
            <PullDownNote pull={pull} />
            {header}
          </View>
        }
        ListEmptyComponent={
          <View className={`${COLUMN} grow`} style={column}>
            {children ?? <EmptyBlock icon="bell" text={t('notifications.empty')} />}
          </View>
        }
        stickySectionHeadersEnabled={false}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          // Lets the empty block fill the free space and sit in its middle.
          flexGrow: 1,
          paddingTop: insets.top + spacing.sm,
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
        }}
      />
      <AndroidStatusBarStrip />
    </>
  );
}
