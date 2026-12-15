import { ScrollView, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PageHeader } from '@/components/ui/page-header';
import { size, spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';

import { LockNote } from './sheet-frame';

/**
 * Account › Admin record (system admin only): every invite, name correction, role change and
 * removal. Our server writes it; the app does not read it yet, so the screen says so.
 */
export function RecordScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const edges = useSafePadding({ top: spacing.sm, side: isTablet ? spacing.xl : spacing.md });
  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="never"
      contentContainerClassName="gap-lg self-center tablet:max-w-form"
      contentContainerStyle={{
        ...edges,
        width: '100%',
        paddingBottom: insets.bottom + size.tabBar + spacing.xl,
      }}
    >
      <PageHeader
        title={t('admin.record')}
        backLabel={t('admin.back')}
        fallback="/members/(account)/account"
      />
      <LockNote text={t('admin.recordRule')} />
      <Text className="text-body text-muted">{t('admin.recordEmpty')}</Text>
    </ScrollView>
  );
}
