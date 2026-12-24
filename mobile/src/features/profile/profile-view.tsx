import type { Href } from 'expo-router';
import { useState } from 'react';
import { Alert, type FlatList, View } from 'react-native';
import Animated, { useComposedEventHandler } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabPageScroll } from '@/components/navigation/tab-bar-shrink';
import { arrowBack } from '@/components/ui/arrow-icons';
import { pullDownControl } from '@/components/ui/pull-down';
import { ScrollHeader, useScrollHeaderHeight } from '@/components/ui/scroll-header';
import { size, spacing } from '@/constants/theme';
import type { FeedPost } from '@/features/members/feed-post';
import { backOnce, useBack } from '@/hooks/use-back';
import { useCoverPassed } from '@/hooks/use-cover-passed';
import type { PullDown } from '@/hooks/use-pull-refresh';
import { mayReportMember } from '@/features/report/report-target';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useTranslation } from '@/i18n';
import type { Loadable } from '@/lib/api/load-state';
import type { StableHorse } from '@/lib/data/stable-horses';
import { useSession } from '@/lib/session';

import { mayAddHorseHere } from './add-horse-button';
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
  /** The horses from our server to pick this person's from. */
  horses: readonly StableHorse[];
  /** Where those horses stand while they load. */
  horseLoad: Loadable;
  /** The updates to pick this person's from, or nothing while they load. */
  posts: readonly FeedPost[] | undefined;
  /** Where those updates stand while they load. */
  postLoad: Loadable;
  /** Whether our server has older updates than these, when the list can say. */
  morePosts?: boolean;
  /** The pull-down that asks our server again for the updates and horses. */
  pull?: PullDown;
  /** Opens Add horse; only a trainer's own page passes it, and it shows in the empty Horses tab. */
  onAddHorse?: () => void;
};

/** The page itself, for anyone's profile; your own has Edit profile and Settings. */
export function ProfileView(props: ProfileViewProps) {
  const { owner, own, opened, horseLoad, postLoad, pull } = props;
  const session = useSession();
  const onAddHorse = mayAddHorseHere(own, session) ? props.onAddHorse : undefined;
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
  const profile = buildProfile(owner, props.posts ?? [], props.horses);
  const horsesReady = isReady(horseLoad);
  const postsReady = isReady(postLoad);

  return (
    <View className="flex-1 bg-background">
      {/* A list, so a trainer with many updates only draws the rows of photos on screen. */}
      <Animated.FlatList
        ref={scrollRef}
        refreshControl={pullDownControl(pull)}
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
              morePosts={props.morePosts}
              pull={pull}
            />
            <View className="self-center" style={{ width: '100%' }}>
              <ProfileTabs value={tab} onChange={setTab} />
            </View>
          </View>
        }
        ListEmptyComponent={tab === 'posts' ? <PostsEmpty load={postLoad} own={own} /> : undefined}
        ListFooterComponent={
          tab === 'horses' ? (
            <HorsesTab profile={profile} load={horseLoad} onAddHorse={onAddHorse} />
          ) : undefined
        }
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          flexGrow: 1,
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
        }}
      />
      <TopButtons passed={passed} own={own} opened={opened} owner={owner} />
    </View>
  );
}

const isReady = (load: Loadable) => load.state === 'ready';

/** The person's horses, or their shapes or problem while they load. */
function HorsesTab({
  profile,
  load,
  onAddHorse,
}: {
  profile: Profile;
  load: Loadable;
  onAddHorse: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  return (
    <View className="self-center" style={{ width: '100%' }}>
      {!isReady(load) ? (
        <TabNotLoaded load={load} title={t('horses.cantLoad')} />
      ) : (
        <HorsesGrid profile={profile} onAddHorse={onAddHorse} />
      )}
    </View>
  );
}

/** No updates, or their shapes or problem while they load. */
function PostsEmpty({ load, own }: { load: Loadable; own: boolean }) {
  const { t } = useTranslation();
  if (isReady(load)) return <NoPosts own={own} />;
  return <TabNotLoaded load={load} title={t('members.feed.cantLoad')} />;
}

type TopButtonsProps = { passed: boolean; own: boolean; opened: boolean; owner: ProfileOwner };

/**
 * Back whenever the profile was opened from another page (even your own), then Settings on your
 * own profile or More on someone else's. They sit in the bar that appears once the cover has gone.
 */
function TopButtons({ passed, own, opened, owner }: TopButtonsProps) {
  const { t } = useTranslation();
  const back = useBack('/members/home');
  const openScreen = useOpenScreen();
  const reportable = mayReportMember(useSession(), owner.id);
  const name = owner.name;
  const end = own
    ? {
        label: t('profile.settings'),
        icon: 'gear' as const,
        onPress: () => openScreen('/members/settings'),
      }
    : reportable
      ? {
          label: t('profile.more'),
          icon: 'more' as const,
          onPress: () => showMore(owner, t, openScreen),
        }
      : undefined;

  return (
    <ScrollHeader
      passed={passed}
      title={name}
      start={
        opened
          ? { label: t('profile.back'), icon: arrowBack(), onPress: backOnce(back) }
          : undefined
      }
      end={end}
      scrim
    />
  );
}

type Translate = ReturnType<typeof useTranslation>['t'];

/**
 * Report, which the App Store requires wherever people post (Guideline 1.2); members do not block
 * each other, reports go to the system admin (issue #206). Only owners and trainers have it.
 */
function showMore(owner: ProfileOwner, t: Translate, openScreen: (href: Href) => void) {
  const report = () =>
    openScreen(`/members/report/${owner.id}?kind=member&name=${encodeURIComponent(owner.name)}`);
  Alert.alert(t('profile.moreTitle', { name: owner.name }), undefined, [
    { text: t('profile.report'), onPress: report },
    { text: t('profile.cancel'), style: 'cancel' },
  ]);
}
