import { Image, type ImageSource } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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

/** One line under the name, such as "Horses 4". Tapping it opens that tab. */
export type AccountRow = { key: string; label: string; count: number; onPress: () => void };

type Props = {
  name: string;
  /** "Al Leith Racing Member", "Trainer" or "System admin". */
  badge: string;
  /** The person's portrait. Without one, their initials show. */
  photo?: ImageSource;
  /** A trainer's Updates, Races and Horses with how many of each. */
  rows?: readonly AccountRow[];
};

/**
 * The Account tab, the same for every role: the stable's latest win as the cover, the photo, the
 * name and the role's label. No bio (decision 0027). A trainer also gets their counts as rows.
 */
export function MemberAccountScreen({ name, badge, photo, rows }: Props) {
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
          {rows && rows.length > 0 ? <CountRows rows={rows} /> : null}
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

/** "Updates 8 / Races 3 / Horses 4" as one card of rows, each opening its tab. */
function CountRows({ rows }: { rows: readonly AccountRow[] }) {
  return (
    <View className="mt-sm overflow-hidden rounded-card border border-hairline bg-surface">
      {rows.map((row, index) => (
        <Pressable
          key={row.key}
          accessibilityRole="button"
          accessibilityLabel={`${row.label}, ${row.count}`}
          onPress={row.onPress}
          className="min-h-control flex-row items-center gap-sm px-md active:opacity-70"
        >
          {index > 0 ? <View className="absolute inset-x-0 top-0 h-hair bg-hairline" /> : null}
          <Text className="flex-1 text-label font-semibold text-foreground">{row.label}</Text>
          <Text className="text-label text-muted">{row.count}</Text>
          <Text className="text-label text-muted">›</Text>
        </Pressable>
      ))}
    </View>
  );
}
