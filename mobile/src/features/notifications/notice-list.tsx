import type { Href } from 'expo-router';
import type { ReactNode } from 'react';
import { SectionList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PageHeader } from '@/components/ui/page-header';
import { size, spacing } from '@/constants/theme';
import { useTranslation } from '@/i18n';

import { COLUMN, type Line, NoticeRow, useColumnPadding } from './notice-row';

export type NoticeListProps = {
  lines: Line[];
  fallback: Href;
  onOpen?: (line: Line) => void;
  /** Only for the member's list: the pull-down spinner, and whether the last asking failed. */
  refresh?: { pulled: boolean; onRefresh: () => void; failed: boolean };
  /** Shown in place of the list while it loads or when it could not load. */
  children?: ReactNode;
};

export function NoticeList({ lines, fallback, onOpen, refresh, children }: NoticeListProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const column = useColumnPadding();
  const sections = [
    { title: t('notifications.new'), data: lines.filter((line) => line.unread) },
    { title: t('notifications.earlier'), data: lines.filter((line) => !line.unread) },
  ].filter((section) => section.data.length > 0);

  return (
    <SectionList
      className="bg-background"
      sections={sections}
      keyExtractor={(line) => line.key}
      renderItem={({ item }) => <NoticeRow line={item} onOpen={() => onOpen?.(item)} />}
      renderSectionHeader={({ section }) => (
        <Text
          accessibilityRole="header"
          className={`${COLUMN} bg-background pb-xs pt-md text-eyebrow uppercase tracking-widest text-muted`}
          style={column}
        >
          {section.title}
        </Text>
      )}
      refreshing={refresh?.pulled ?? false}
      onRefresh={refresh?.onRefresh}
      ListHeaderComponent={
        <View className={COLUMN} style={column}>
          <PageHeader
            title={t('notifications.title')}
            backLabel={t('notifications.back')}
            fallback={fallback}
          />
          {refresh?.failed ? (
            <Text className="px-xs pt-sm text-caption text-muted">
              {t('loadProblem.savedNote')}
            </Text>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        <View className={COLUMN} style={column}>
          {children ?? (
            <Text className="pt-md text-body text-muted">{t('notifications.empty')}</Text>
          )}
        </View>
      }
      stickySectionHeadersEnabled={false}
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{
        paddingTop: insets.top + spacing.sm,
        paddingBottom: insets.bottom + size.tabBar + spacing.xl,
      }}
    />
  );
}
