import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { arrowBack } from '@/components/ui/arrow-icons';
import { FocusedStatusBar } from '@/components/ui/focused-status-bar';
import { GlassPill } from '@/components/ui/glass-pill';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { size, spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScheme } from '@/hooks/use-theme';
import { getAllPosts } from '@/features/post/all-posts';
import { useTranslation } from '@/i18n';
import { getPerson } from '@/lib/data/community';
import { useStableHorses } from '@/lib/data/stable-horses';
import { getAllWins } from '@/lib/data/wins';
import { ownTrainerKey, useSession } from '@/lib/session';

import { HorsesGrid, PostsGrid, type ProfileTab, ProfileTabs } from './profile-content';
import { buildProfile } from './profile-data';
import { ProfileHeader } from './profile-header';

/**
 * A profile, like Instagram: cover, photo, name and role (no bio, decision 0027), then Updates and
 * Horses. It is also a trainer's own Account tab, with Edit profile and Settings; someone else's
 * has Back and More (Report, Block).
 */
type ProfileScreenProps = {
  personKey: string | undefined;
  /** True when opened on top of another page (Community, Home, a post), so it needs Back. */
  opened?: boolean;
};

export function ProfileScreen({ personKey, opened = false }: ProfileScreenProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const scheme = useScheme();
  const [tab, setTab] = useState<ProfileTab>('posts');
  const session = useSession();
  const person = getPerson(personKey);
  // Quick to build: a few dozen wins and horses at most.
  // Follows the horse list, so a horse a trainer adds shows on their profile at once.
  const horses = useStableHorses();
  const profile = person ? buildProfile(person, getAllPosts(), getAllWins(), horses) : undefined;
  if (!profile)
    return <ScreenPlaceholder title={t('members.tabs.account')} message={t('profile.notFound')} />;
  const own = session !== undefined && profile.person.member.key === ownTrainerKey(session);

  return (
    <View className="flex-1 bg-background">
      <FocusedStatusBar style={profile.cover || scheme === 'dark' ? 'light' : 'dark'} />
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        contentContainerClassName="gap-md"
        contentContainerStyle={{ paddingBottom: insets.bottom + size.tabBar + spacing.xl }}
      >
        <ProfileHeader profile={profile} own={own} />
        <View className="gap-md self-center tablet:max-w-form" style={{ width: '100%' }}>
          <ProfileTabs value={tab} onChange={setTab} />
          {tab === 'posts' ? <PostsGrid profile={profile} /> : <HorsesGrid profile={profile} />}
        </View>
      </ScrollView>
      <TopButtons
        own={own}
        opened={opened}
        onPhoto={profile.cover !== undefined}
        name={t(`team.members.${profile.person.member.key}.name`)}
      />
    </View>
  );
}

type TopButtonsProps = { own: boolean; opened: boolean; onPhoto: boolean; name: string };

/**
 * Over the cover: Back whenever the profile was opened from another page (even your own), then
 * Settings on your own profile or More on someone else's.
 */
function TopButtons({ own, opened, onPhoto, name }: TopButtonsProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const padding = useSafePadding({ top: spacing.sm, side: spacing.md });
  const back = () => (router.canGoBack() ? router.back() : router.replace('/members/home'));

  return (
    <View
      className="absolute inset-x-0 top-0 flex-row justify-between"
      style={{
        paddingTop: padding.paddingTop,
        paddingLeft: padding.paddingLeft,
        paddingRight: padding.paddingRight,
      }}
    >
      {opened ? (
        <GlassPill label={t('profile.back')} icon={arrowBack()} onPhoto={onPhoto} onPress={back} />
      ) : (
        <View />
      )}
      {own ? (
        <GlassPill
          label={t('profile.settings')}
          icon={{ ios: 'gearshape', android: 'settings' }}
          onPhoto={onPhoto}
          onPress={() => router.push('/members/settings')}
        />
      ) : (
        <GlassPill
          label={t('profile.more')}
          icon={{ ios: 'ellipsis', android: 'more_horiz' }}
          onPhoto={onPhoto}
          onPress={() => showMore(name, t)}
        />
      )}
    </View>
  );
}

type Translate = ReturnType<typeof useTranslation>['t'];

/**
 * Report and Block, which the App Store requires wherever people post (Guideline 1.2).
 * They need our server to work, so for now they say so honestly instead of pretending.
 */
function showMore(name: string, t: Translate) {
  const notYet = () => Alert.alert(t('profile.needsServer'));
  Alert.alert(t('profile.moreTitle', { name }), undefined, [
    { text: t('profile.report'), onPress: notYet },
    { text: t('profile.block'), style: 'destructive', onPress: notYet },
    { text: t('profile.cancel'), style: 'cancel' },
  ]);
}
