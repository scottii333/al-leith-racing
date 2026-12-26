import { I18nManager, Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTheme } from '@/hooks/use-theme';
import { useWebsitePage } from '@/hooks/use-website-page';
import { useTranslation } from '@/i18n';

/** The privacy policy, the terms and Contact us, the last line of Home: a visitor has no Settings. */
export function PolicyLinks() {
  const { t } = useTranslation();
  const openPage = useWebsitePage();
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.edge });

  return (
    <View className="flex-row flex-wrap gap-x-lg" style={{ paddingLeft, paddingRight }}>
      <PageLink label={t('settings.privacy')} onPress={() => openPage('privacy')} />
      <PageLink label={t('home.terms')} onPress={() => openPage('terms')} />
      <PageLink label={t('settings.contact')} onPress={() => openPage('contact')} />
    </View>
  );
}

/** Home's own link look ("See all"), with the arrow Settings puts beside a page on our website. */
function PageLink({ label, onPress }: { label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      // Read the words only, not the arrow's name.
      accessibilityLabel={label}
      onPress={onPress}
      className="min-h-touch min-w-touch shrink flex-row items-center gap-xs active:opacity-70"
    >
      <Text className="shrink text-label text-primary">{label}</Text>
      <Icon name="arrow-up-right" size={14} color={theme.muted} mirrored={I18nManager.isRTL} />
    </Pressable>
  );
}
