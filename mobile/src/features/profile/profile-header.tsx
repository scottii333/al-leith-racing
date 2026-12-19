import { Image } from 'expo-image';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassPill } from '@/components/ui/glass-pill';
import { InitialsAvatar } from '@/components/ui/initials-avatar';
import { PullDownNote } from '@/components/ui/pull-down';
import { palette, size, spacing } from '@/constants/theme';
import { pluralForm } from '@/features/races/race-text';
import type { PullDown } from '@/hooks/use-pull-refresh';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';

import { postCountOf, type Profile } from './profile-data';

const AVATAR = size.thumbLarge;
// Brand navy in both themes: the dark theme's "primary" is cream, which would hide the white buttons.
const BRAND_BACKGROUND = palette.light.primary;
const COVER = require('../../assets/profile/cover.jpg');

/** How tall the cover is, clock area included, so the screen knows when it has scrolled away. */
export function useProfileCoverHeight() {
  const { isTablet } = useScreenSize();
  return (isTablet ? size.featureCard : size.storyPhoto) + useSafeAreaInsets().top;
}

/**
 * The top of a profile: the Al Leith background from edge to edge (under the clock), the same for
 * everyone and never changed by anyone (decision 0038), the profile photo on top of it, the counts,
 * the name and role (no bio, decision 0027), and Edit profile on your own profile.
 */
type ProfileHeaderProps = {
  profile: Profile;
  own: boolean;
  /** False while the horses are not loaded, so the header never says "No horses" by mistake. */
  horsesCounted?: boolean;
  /** False while the updates are not loaded, for the same reason. */
  postsCounted?: boolean;
  /** Its short note shows under the name when asking our server again failed. */
  pull?: PullDown;
};

export function ProfileHeader(props: ProfileHeaderProps) {
  const { profile, own, horsesCounted = true, postsCounted = true, pull } = props;
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  const { isTablet } = useScreenSize();
  const coverHeight = useProfileCoverHeight();
  const { paddingLeft, paddingRight } = useSafePadding({
    side: isTablet ? spacing.xl : spacing.md,
  });
  const { name, role } = profile.owner;

  return (
    <View>
      {/* Decoration only, so screen readers skip it; navy shows behind it while it loads. */}
      <Image
        source={COVER}
        contentFit="cover"
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={{ width: '100%', height: coverHeight, backgroundColor: BRAND_BACKGROUND }}
      />
      <View
        className="gap-compact self-center tablet:max-w-form"
        style={{ paddingLeft, paddingRight, width: '100%' }}
      >
        {/* Drawn after the cover, so the profile photo always sits on top of it. */}
        <View className="flex-row items-end gap-md" style={{ marginTop: -AVATAR / 2 }}>
          <View className="rounded-full bg-background p-xs">
            <InitialsAvatar
              name={name}
              photoUrl={profile.owner.photoUrl}
              size={AVATAR}
              textClassName="font-display text-number"
            />
          </View>
          <Counts profile={profile} horsesCounted={horsesCounted} postsCounted={postsCounted} />
        </View>
        <View className="gap-xs">
          <Text accessibilityRole="header" className="font-display text-title text-foreground">
            {name}
          </Text>
          <Text className="text-label text-muted">{role}</Text>
        </View>
        <PullDownNote pull={pull} />
        {own ? (
          <GlassPill
            label={t('profile.editProfile')}
            title={t('profile.editProfile')}
            large
            onPress={() => openScreen('/members/edit-profile')}
          />
        ) : null}
      </View>
    </View>
  );
}

type CountsProps = { profile: Profile; horsesCounted: boolean; postsCounted: boolean };

/** "4 posts · 4 horses", next to the profile photo. */
function Counts({ profile, horsesCounted, postsCounted }: CountsProps) {
  const { t, language } = useTranslation();
  const posts = postCountOf(profile);
  const horses = profile.horses.length;
  return (
    <View className="flex-1 flex-row flex-wrap gap-md pb-sm">
      {postsCounted ? (
        <Text className="text-label text-foreground">
          {posts.atLeast
            ? t('profile.postCountAtLeast', { count: String(posts.count) })
            : t(`profile.postCount.${pluralForm(posts.count, language)}`, {
                count: String(posts.count),
              })}
        </Text>
      ) : null}
      {horsesCounted ? (
        <Text className="text-label text-foreground">
          {t(`horses.count.${pluralForm(horses, language)}`, { count: String(horses) })}
        </Text>
      ) : null}
    </View>
  );
}
