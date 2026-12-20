import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import { Eyebrow } from '@/components/ui/eyebrow';
import { CountryFlag } from '@/components/ui/country-flag';
import { size, spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';

const COUNTRIES = ['libya', 'uae', 'uk', 'france'] as const;

/** One photo, one sentence and the four countries, each with its flag. Read only: there is no About page yet. */
export function OurStory() {
  const { t } = useTranslation();
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.md });

  return (
    <View style={{ paddingLeft, paddingRight }}>
      <View className="overflow-hidden rounded-hero border border-hairline bg-surface">
        <Image
          source={require('../../assets/about/trophy-presentation.jpg')}
          alt={t('home.story.imageAlt')}
          contentFit="cover"
          transition={200}
          style={{ height: size.storyPhoto }}
        />
        <View className="gap-sm p-edge">
          <Eyebrow spacing="wider" className="text-eyebrow text-muted">
            {t('home.story.eyebrow')}
          </Eyebrow>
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
