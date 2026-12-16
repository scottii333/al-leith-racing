import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, type FlatList, View } from 'react-native';
import Animated, { useComposedEventHandler } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabPageScroll } from '@/components/navigation/tab-bar-shrink';
import { arrowBack } from '@/components/ui/arrow-icons';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { ScrollHeader, useScrollHeaderHeight } from '@/components/ui/scroll-header';
import { size, spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useCoverPassed } from '@/hooks/use-cover-passed';
import type { FeedPost } from '@/features/members/sample-posts';
import { getAllPosts } from '@/features/post/all-posts';
import { useTranslation } from '@/i18n';
import type { Loadable } from '@/lib/api/load-state';
import { getPerson } from '@/lib/data/community';
import { getStableHorses, type StableHorse } from '@/lib/data/stable-horses';
import { mayView, useSession } from '@/lib/session';

import {
  HorsesGrid,
  NoPosts,
  PostsRow,
  type ProfileTab,
  ProfileTabs,
  usePostTileSize,
} from './profile-content';
import { buildProfile, inRowsOf, type ProfileOwner } from './profile-data';
import { ProfileHeader, useProfileCoverHeight } from './profile-header';
import { HorsesNotLoaded } from './profile-horses-not-loaded';

/**
 * A trainer's profile, like Instagram: the Al Leith background, photo, name and role (no bio, decision
 * 0027), then Updates and Horses. Someone else's has Back and More (Report, Block).
 */
type ProfileScreenProps = {
  personKey: string | undefined;
  /** True when opened on top of another page (Community, Home, a post), so it needs Back. */
  opened?: boolean;
};

export function ProfileScreen({ personKey, opened = false }: ProfileScreenProps) {
  const { t } = useTranslation();
  const session = useSession();
  const found = getPerson(personKey);
  const person = found && mayView(session, [found.member.key]) ? found : undefined;
  if (!person)
    return <ScreenPlaceholder title={t('members.tabs.account')} message={t('profile.notFound')} />;
  const { member } = person;
  const owner = {
    id: member.key,
    name: t(`team.members.${member.key}.name`),
    role: t(`team.members.${member.key}.role`),
    member,
  };
  return <ProfileView owner={owner} own={false} opened={opened} />;
}

type ProfileViewProps = {
  owner: ProfileOwner;
  own: boolean;
  opened: boolean;
  /** The horses to pick this person's from; the stable's listed horses unless given. */
  horses?: readonly StableHorse[];
  /** Where those horses stand when they come from our server; nothing for the listed horses, always ready. */
  horseLoad?: Loadable;
};

/** The page itself, for anyone's profile; your own has Edit profile and Settings. */
export function ProfileView({ owner, own, opened, horses, horseLoad }: ProfileViewProps) {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<ProfileTab>('posts');
  const { passed, onScroll: onCoverScroll } = useCoverPassed(
    useProfileCoverHeight(),
    useScrollHeaderHeight(),
  );
  // A trainer's own Account tab shrinks the menu; a profile opened from a list keeps it full size.
  const { ref: scrollRef, onScroll: onTabScroll } = useTabPageScroll<FlatList<FeedPost[]>>(
    own && !opened,
  );
  const onScroll = useComposedEventHandler([onCoverScroll, onTabScroll]);
  const tile = usePostTileSize();
  const profile = buildProfile(owner, getAllPosts(), horses ?? getStableHorses());
  const horsesReady = !horseLoad || horseLoad.state === 'ready';

  return (
    <View className="flex-1 bg-background">
      {/* A list, so a trainer with many updates only draws the rows of photos on screen. */}
      <Animated.FlatList
        ref={scrollRef}
        data={tab === 'posts' ? inRowsOf(profile.posts, 3) : []}
        keyExtractor={(row) => row.map((post) => post.key).join()}
        renderItem={({ item }) => <PostsRow posts={item} tile={tile} />}
        ListHeaderComponent={
          <View className="gap-md pb-md">
            <ProfileHeader profile={profile} own={own} horsesCounted={horsesReady} />
            <View className="self-center tablet:max-w-form" style={{ width: '100%' }}>
              <ProfileTabs value={tab} onChange={setTab} />
            </View>
          </View>
        }
        ListEmptyComponent={tab === 'posts' ? <NoPosts /> : undefined}
        ListFooterComponent={
          tab === 'horses' ? (
            <View className="self-center tablet:max-w-form" style={{ width: '100%' }}>
              {horseLoad && !horsesReady ? (
                <HorsesNotLoaded load={horseLoad} />
              ) : (
                <HorsesGrid profile={profile} />
              )}
            </View>
          ) : undefined
        }
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingBottom: insets.bottom + size.tabBar + spacing.xl }}
      />
      <TopButtons passed={passed} own={own} opened={opened} name={owner.name} />
    </View>
  );
}

type TopButtonsProps = { passed: boolean; own: boolean; opened: boolean; name: string };

/**
 * Back whenever the profile was opened from another page (even your own), then Settings on your
 * own profile or More on someone else's. They sit in the bar that appears once the cover has gone.
 */
function TopButtons({ passed, own, opened, name }: TopButtonsProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const back = useBack('/members/home');
  const end = own
    ? {
        label: t('profile.settings'),
        icon: 'gear' as const,
        onPress: () => router.push('/members/settings'),
      }
    : {
        label: t('profile.more'),
        icon: 'more' as const,
        onPress: () => showMore(name, t),
      };

  return (
    <ScrollHeader
      passed={passed}
      title={name}
      start={opened ? { label: t('profile.back'), icon: arrowBack(), onPress: back } : undefined}
      end={end}
    />
  );
}

type Translate = ReturnType<typeof useTranslation>['t'];

/**
 * Report and Block, which the App Store requires wherever people post (Guideline 1.2).
 * They need our server to work, so for now they say so honestly instead of pretending.
 */
function showMore(name: string, t: Translate) {
  const notYet = () => Alert.alert(t('common.notSent'));
  Alert.alert(t('profile.moreTitle', { name }), undefined, [
    { text: t('profile.report'), onPress: notYet },
    { text: t('profile.block'), style: 'destructive', onPress: notYet },
    { text: t('profile.cancel'), style: 'cancel' },
  ]);
}
