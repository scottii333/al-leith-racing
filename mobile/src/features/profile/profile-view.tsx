import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, type FlatList, View } from 'react-native';
import Animated, { useComposedEventHandler } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabPageScroll } from '@/components/navigation/tab-bar-shrink';
import { arrowBack } from '@/components/ui/arrow-icons';
import { ScrollHeader, useScrollHeaderHeight } from '@/components/ui/scroll-header';
import { size, spacing } from '@/constants/theme';
import type { FeedPost } from '@/features/members/feed-post';
import { useBack } from '@/hooks/use-back';
import { useCoverPassed } from '@/hooks/use-cover-passed';
import { useTranslation } from '@/i18n';
import type { Loadable } from '@/lib/api/load-state';
import { getStableHorses, type StableHorse } from '@/lib/data/stable-horses';

import {
  HorsesGrid,
  NoPosts,
  PostsRow,
  type ProfileTab,
  ProfileTabs,
  usePostTileSize,
} from './profile-content';
import { buildProfile, inRowsOf, type Profile, type ProfileOwner } from './profile-data';
import { ProfileHeader, useProfileCoverHeight } from './profile-header';
import { TabNotLoaded } from './profile-tab-not-loaded';

type ProfileViewProps = {
  owner: ProfileOwner;
  own: boolean;
  opened: boolean;
  /** The horses to pick this person's from; the stable's listed horses unless given. */
  horses?: readonly StableHorse[];
  /** Where those horses stand when they come from our server; nothing for the listed horses, always ready. */
  horseLoad?: Loadable;
  /** The feed to pick this person's updates from; none for a Team page trainer, who never posts. */
  posts?: readonly FeedPost[];
  /** Where those updates stand while they load from our server. */
  postLoad?: Loadable;
};

/** The page itself, for anyone's profile; your own has Edit profile and Settings. */
export function ProfileView(props: ProfileViewProps) {
  const { owner, own, opened, horseLoad, postLoad } = props;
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
  const profile = buildProfile(owner, props.posts ?? [], props.horses ?? getStableHorses());
  const horsesReady = isReady(horseLoad);
  const postsReady = isReady(postLoad);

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
            <ProfileHeader
              profile={profile}
              own={own}
              horsesCounted={horsesReady}
              postsCounted={postsReady}
            />
            <View className="self-center tablet:max-w-form" style={{ width: '100%' }}>
              <ProfileTabs value={tab} onChange={setTab} />
            </View>
          </View>
        }
        ListEmptyComponent={tab === 'posts' ? <PostsEmpty load={postLoad} /> : undefined}
        ListFooterComponent={
          tab === 'horses' ? <HorsesTab profile={profile} load={horseLoad} /> : undefined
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

/** True when there is nothing to wait for: loaded from our server, or facts kept in the app. */
const isReady = (load: Loadable | undefined) => !load || load.state === 'ready';

/** The person's horses, or their shapes or problem while they load. */
function HorsesTab({ profile, load }: { profile: Profile; load: Loadable | undefined }) {
  const { t } = useTranslation();
  return (
    <View className="self-center tablet:max-w-form" style={{ width: '100%' }}>
      {load && !isReady(load) ? (
        <TabNotLoaded load={load} title={t('horses.cantLoad')} />
      ) : (
        <HorsesGrid profile={profile} />
      )}
    </View>
  );
}

/** No updates, or their shapes or problem while they load. */
function PostsEmpty({ load }: { load: Loadable | undefined }) {
  const { t } = useTranslation();
  if (!load || isReady(load)) return <NoPosts />;
  return <TabNotLoaded load={load} title={t('members.feed.cantLoad')} />;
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
