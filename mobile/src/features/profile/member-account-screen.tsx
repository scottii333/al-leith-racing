import { Image, type ImageSource } from 'expo-image';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FocusedStatusBar } from '@/components/ui/focused-status-bar';
import { GlassPill } from '@/components/ui/glass-pill';
import { palette, size, spacing, withAlpha } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { getLatestWins } from '@/lib/data/wins';
import { initials } from '@/lib/initials';

const AVATAR = size.thumbLarge;
const scrim = palette.dark['hero-scrim'];
const COVER_FADE = `linear-gradient(to bottom, ${withAlpha(scrim, 0.5)} 0%, ${withAlpha(scrim, 0)} 45%)`;

type Props = {
  name: string;
  /** "Al Leith Racing Member", "Trainer" or "System admin". */
  badge: string;
  /** The person's portrait. Without one, their initials show. */
  photo?: ImageSource;
};

/**
 * The Account tab for owners and the admin: the stable's latest win as the cover, the photo, the
 * name and the role's label. No bio (decision 0027). Trainers see their profile instead.
 */
export function MemberAccountScreen({ name, badge, photo }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const sides = useSafePadding({ side: isTablet ? spacing.xl : spacing.md });
  const top = useSafePadding({ top: spacing.sm, side: spacing.md });
  const cover = getLatestWins(1)[0];
  const coverHeight = (isTablet ? size.featureCard : size.storyPhoto) + insets.top;

  return (
    <View className="flex-1 bg-background">
      <FocusedStatusBar style="light" />
      <ScrollView contentInsetAdjustmentBehavior="never">
        <View className="w-full bg-tint" style={{ height: coverHeight }}>
          {cover ? (
            <Image
              source={cover.newsPhoto ?? cover.photo}
              alt={t('profile.coverAlt', { name })}
              contentFit="cover"
              style={StyleSheet.absoluteFill}
            />
          ) : null}
          <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { experimental_backgroundImage: COVER_FADE }]}
          />
        </View>
        <View
          className="gap-sm self-center tablet:max-w-form"
          style={{
            paddingLeft: sides.paddingLeft,
            paddingRight: sides.paddingRight,
            width: '100%',
          }}
        >
          <View
            className="self-start rounded-full bg-background p-xs"
            style={{ marginTop: -AVATAR / 2 }}
          >
            <Avatar name={name} photo={photo} />
          </View>
          <Text accessibilityRole="header" className="font-display text-title text-foreground">
            {name}
          </Text>
          <View className="self-start rounded-full bg-tint px-compact py-xs">
            <Text className="text-label text-gold">{badge}</Text>
          </View>
        </View>
      </ScrollView>
      <View
        className="absolute inset-x-0 top-0 flex-row justify-end"
        style={{
          paddingTop: top.paddingTop,
          paddingLeft: top.paddingLeft,
          paddingRight: top.paddingRight,
        }}
      >
        <GlassPill
          label={t('profile.settings')}
          icon={{ ios: 'gearshape', android: 'settings' }}
          onPhoto
          onPress={() => router.push('/members/settings')}
        />
      </View>
    </View>
  );
}

/** The round photo, or the initials on navy when there is no photo. */
function Avatar({ name, photo }: { name: string; photo?: ImageSource }) {
  if (photo) {
    return (
      <Image
        source={photo}
        alt=""
        contentFit="cover"
        style={{ width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2 }}
      />
    );
  }
  return (
    <View
      accessible={false}
      className="items-center justify-center rounded-full bg-primary"
      style={{ width: AVATAR, height: AVATAR }}
    >
      <Text className="font-display text-title text-on-primary">{initials(name)}</Text>
    </View>
  );
}
