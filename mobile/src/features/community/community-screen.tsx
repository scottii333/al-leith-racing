import { Link } from 'expo-router';
import { useState } from 'react';
import { type FlatList, Pressable, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabPageScroll } from '@/components/navigation/tab-bar-shrink';
import { caretForward } from '@/components/ui/arrow-icons';
import { EmptyBlock } from '@/components/ui/empty-block';
import { Icon } from '@/components/ui/icon';
import { LogoAvatar } from '@/components/ui/logo-avatar';
import { LoadProblem } from '@/components/ui/load-problem';
import { pullDownControl } from '@/components/ui/pull-down';
import { SearchBar } from '@/components/ui/search-bar';
import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { AndroidStatusBarStrip } from '@/components/ui/status-bar-strip';
import { size, spacing } from '@/constants/theme';
import { pluralForm } from '@/features/races/race-text';
import { guardLinkPress } from '@/hooks/use-open-screen';
import { reloadTogether, usePullRefresh } from '@/hooks/use-pull-refresh';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { type ServerHorse, useHorses } from '@/lib/api/horses';
import type { TrainerAccount } from '@/lib/api/trainer-accounts';
import { wordLines } from '@/lib/word-lines';

import { filterTrainers, horseCountOf } from './community-people';
import { useTrainerList } from '@/hooks/use-trainer-list';

const AVATAR = size.touch;
/** About one phone screen of row shapes while the trainers load. */
const PLACEHOLDER_ROWS = 6;

type Trainers = ReturnType<typeof useTrainerList>;

/**
 * The Trainers tab for owners and the admin (also opened by "See all" on Updates): every trainer
 * account from our server, searched by full name. A tap opens their profile inside the tab.
 */
export function CommunityScreen() {
  const insets = useSafeAreaInsets();
  const { ref: scrollRef, onScroll } = useTabPageScroll<FlatList<TrainerAccount>>();
  const edges = useSafePadding({ top: spacing.sm, side: spacing.md });
  const [query, setQuery] = useState('');
  const list = useTrainerList();
  const { horses, reload: reloadHorses } = useHorses();
  const shown = list.state === 'ready' ? filterTrainers(list.trainers ?? [], query) : [];
  // The "N horses" captions come from the horses, so a pull down asks for both.
  const pull = usePullRefresh(reloadTogether([list.reload, reloadHorses]), false);

  return (
    <>
      <Animated.FlatList
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        className="bg-background"
        data={shown}
        keyExtractor={(trainer) => trainer.id}
        renderItem={({ item }) => <TrainerRow trainer={item} horses={horses} />}
        ItemSeparatorComponent={() => <View className="h-hair bg-hairline" />}
        ListHeaderComponent={<CommunityHeader query={query} onQuery={setQuery} list={list} />}
        ListFooterComponent={shown.length > 0 ? <View className="h-hair bg-hairline" /> : undefined}
        ListEmptyComponent={<NoTrainers list={list} />}
        refreshControl={pullDownControl(list.state === 'ready' ? pull : undefined)}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentInsetAdjustmentBehavior="never"
        contentContainerClassName="self-center"
        contentContainerStyle={{
          width: '100%',
          // Lets an empty block fill the free space and sit in its middle.
          flexGrow: 1,
          paddingTop: edges.paddingTop,
          paddingLeft: edges.paddingLeft,
          paddingRight: edges.paddingRight,
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
        }}
      />
      <AndroidStatusBarStrip />
    </>
  );
}

type HeaderProps = { query: string; onQuery: (text: string) => void; list: Trainers };

function CommunityHeader({ query, onQuery, list }: HeaderProps) {
  const { t } = useTranslation();

  return (
    <View className="gap-md pb-md">
      {/* A tab's first page, so no Back. */}
      <Text accessibilityRole="header" className="font-display text-hero text-foreground">
        {t('community.title')}
      </Text>
      <SearchBar placeholder={t('community.search')} value={query} onChangeText={onQuery} />
      {list.state === 'ready' && list.failed ? (
        <Text className="text-caption text-muted">{t('loadProblem.savedNote')}</Text>
      ) : null}
    </View>
  );
}

/** What stands in for an empty list: shapes while slow, the problem, or a short note. */
function NoTrainers({ list }: { list: Trainers }) {
  const { t } = useTranslation();
  if (list.state === 'shimmer') return <RowPlaceholders />;
  if (list.state === 'problem')
    return <LoadProblem title={t('community.cantLoad')} onRetry={list.reload} />;
  if (list.state === 'quiet') return null;
  const none = (list.trainers ?? []).length === 0;
  return (
    <EmptyBlock
      icon={none ? 'users-three' : 'search'}
      text={none ? t('community.none') : t('community.empty')}
      muted
    />
  );
}

type RowProps = { trainer: TrainerAccount; horses: readonly ServerHorse[] | undefined };

/** Photo or logo, full name, role and, once the horses are in, how many; opens the trainer's profile. */
function TrainerRow({ trainer, horses }: RowProps) {
  const { t, language } = useTranslation();
  const theme = useTheme();
  const role = t('members.roles.trainer');
  const count = horses ? horseCountOf(trainer.id, horses) : undefined;
  const caption =
    count === undefined
      ? role
      : `${role} · ${t(`horses.count.${pluralForm(count, language)}`, { count: String(count) })}`;

  return (
    <Link href={`/members/member/${trainer.id}`} onPress={guardLinkPress} asChild>
      <Pressable
        // Home has rows with the same label underneath, so screen tests tap this unique id.
        testID={`community-person-${trainer.id}`}
        accessibilityRole="button"
        accessibilityLabel={t('community.open', { name: trainer.name })}
        className="min-h-touch flex-row items-center gap-compact py-compact active:opacity-70"
      >
        <LogoAvatar photoUrl={trainer.photoUrl} size={AVATAR} />
        <View className="flex-1">
          <Text
            className="text-button text-foreground"
            numberOfLines={wordLines(trainer.name)}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            {trainer.name}
          </Text>
          <Text className="text-caption text-muted" numberOfLines={1}>
            {caption}
          </Text>
        </View>
        <Icon name={caretForward()} size={18} color={theme.muted} />
      </Pressable>
    </Link>
  );
}

function RowPlaceholders() {
  return (
    <Skeleton>
      {Array.from({ length: PLACEHOLDER_ROWS }, (_, index) => (
        <View key={index} className="min-h-touch flex-row items-center gap-compact py-compact">
          <View style={{ width: AVATAR, height: AVATAR }}>
            <SkeletonBlock className="h-full w-full rounded-full" />
          </View>
          <View className="flex-1 gap-xs">
            <SkeletonBlock className="h-md w-1/2 rounded-sm" />
            <SkeletonBlock className="h-compact w-1/3 rounded-sm" />
          </View>
        </View>
      ))}
    </Skeleton>
  );
}
