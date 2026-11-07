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
import { useTranslation } from '@/i18n';
import { getPerson, SAMPLE_SIGNED_IN } from '@/lib/data/community';
import { getMember } from '@/lib/data/team';
import { getAllWins } from '@/lib/data/wins';

import { HorsesGrid, PostsGrid, type ProfileTab, ProfileTabs } from './profile-content';
import { buildProfile } from './profile-data';
import { ProfileHeader } from './profile-header';

/**
 * A profile, like Instagram: cover, photo, bio, then Posts and Horses. Your own profile has
 * Edit profile and Settings; someone else's has Back and More (Report, Block).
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
  const person = getPerson(personKey);
  // Quick to build: a few dozen wins and horses at most.
  const profile = person ? buildProfile(person, getAllWins(), getMember) : undefined;
  if (!profile)
    return <ScreenPlaceholder title={t('members.tabs.account')} message={t('profile.notFound')} />;
  const own = profile.person.member.key === SAMPLE_SIGNED_IN;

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
          onPress={() =>
            Alert.alert(t('profile.settings'), undefined, [
              {
                text: t('profile.signOut'),
                style: 'destructive',
                onPress: () => router.replace('/home'),
              },
              { text: t('profile.cancel'), style: 'cancel' },
            ])
          }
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
