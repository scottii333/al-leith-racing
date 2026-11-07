import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassPill } from '@/components/ui/glass-pill';
import { palette, size, spacing, withAlpha } from '@/constants/theme';
import { pluralForm } from '@/features/races/race-text';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';

import type { Profile } from './profile-data';

const AVATAR = size.thumbLarge;
const scrim = palette.dark['hero-scrim'];
// Darker at the top, so the clock and the buttons stay readable on a bright photo.
const COVER_FADE = `linear-gradient(to bottom, ${withAlpha(scrim, 0.5)} 0%, ${withAlpha(scrim, 0)} 45%)`;

/**
 * The top of a profile: the cover photo from edge to edge (under the clock), the profile photo
 * on top of it, the counts, the name, role and bio, and Edit profile on your own profile.
 */
export function ProfileHeader({ profile, own }: { profile: Profile; own: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { isTablet } = useScreenSize();
  const insets = useSafeAreaInsets();
  const { paddingLeft, paddingRight } = useSafePadding({
    side: isTablet ? spacing.xl : spacing.md,
  });
  const { member } = profile.person;
  const name = t(`team.members.${member.key}.name`);
  const coverHeight = (isTablet ? size.featureCard : size.storyPhoto) + insets.top;

  return (
    <View>
      <View className="w-full bg-tint" style={{ height: coverHeight }}>
        {profile.cover ? (
          <Image
            source={profile.cover}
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
        className="gap-compact self-center tablet:max-w-form"
        style={{ paddingLeft, paddingRight, width: '100%' }}
      >
        {/* Drawn after the cover, so the profile photo always sits on top of it. */}
        <View className="flex-row items-end gap-md" style={{ marginTop: -AVATAR / 2 }}>
          <View className="rounded-full bg-background p-xs">
            <TrainerPhoto member={member} size={AVATAR} corner={AVATAR / 2} />
          </View>
          <Counts profile={profile} />
        </View>
        <View className="gap-xs">
          <Text accessibilityRole="header" className="font-display text-title text-foreground">
            {name}
          </Text>
          <Text className="text-label text-muted">{t(`team.members.${member.key}.role`)}</Text>
          <Text className="text-body text-foreground">{t(`team.members.${member.key}.bio`)}</Text>
        </View>
        {own ? (
          <GlassPill
            label={t('profile.editProfile')}
            title={t('profile.editProfile')}
            large
            onPress={() => router.push('/members/edit-profile')}
          />
        ) : null}
      </View>
    </View>
  );
}

/** "4 posts · 4 horses", next to the profile photo. */
function Counts({ profile }: { profile: Profile }) {
  const { t, language } = useTranslation();
  const posts = profile.posts.length;
  const horses = profile.horses.length;
  return (
    <View className="flex-1 flex-row flex-wrap gap-md pb-sm">
      <Text className="text-label text-foreground">
        {t(`profile.postCount.${pluralForm(posts, language)}`, { count: String(posts) })}
      </Text>
      <Text className="text-label text-foreground">
        {t(`horses.count.${pluralForm(horses, language)}`, { count: String(horses) })}
      </Text>
    </View>
  );
}
