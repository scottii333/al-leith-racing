import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import { CountryFlag } from '@/components/ui/country-flag';
import { size, spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';

const COUNTRIES = ['libya', 'uae', 'uk', 'france'] as const;

/** One photo, one sentence and the four countries, each with its flag. Read only: there is no About page yet. */
export function OurStory() {
  const { t } = useTranslation();
  const { isTablet } = useScreenSize();
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.md });

  return (
    <View style={{ paddingLeft, paddingRight }}>
      <View
        className={`overflow-hidden rounded-hero border border-hairline bg-surface ${isTablet ? 'flex-row' : ''}`}
      >
        <Image
          source={require('../../assets/about/trophy-presentation.jpg')}
          alt={t('home.story.imageAlt')}
          contentFit="cover"
          transition={200}
          style={isTablet ? { flex: 1, minHeight: size.storyPhoto } : { height: size.storyPhoto }}
        />
        <View className={`gap-sm p-edge ${isTablet ? 'flex-1 justify-center' : ''}`}>
          <Text className="text-eyebrow uppercase tracking-wider text-muted">
            {t('home.story.eyebrow')}
          </Text>
          <Text accessibilityRole="header" className="font-display text-section text-foreground">
            {t('home.story.heading')}
          </Text>
          <View className="flex-row flex-wrap gap-sm pt-xs">
            {COUNTRIES.map((country) => (
              <View
                key={country}
                className="flex-row items-center gap-xs rounded-full bg-tint px-compact py-xs"
              >
                <CountryFlag country={country} />
                <Text className="text-caption text-foreground">{t(`countries.${country}`)}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}
