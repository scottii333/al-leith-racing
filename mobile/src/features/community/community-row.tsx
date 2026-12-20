import { Link } from 'expo-router';
import { FlatList, Pressable, Text, View } from 'react-native';

import { Eyebrow } from '@/components/ui/eyebrow';
import { Icon } from '@/components/ui/icon';
import { LogoAvatar } from '@/components/ui/logo-avatar';
import { LoadProblem } from '@/components/ui/load-problem';
import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { radius, size } from '@/constants/theme';
import { guardLinkPress } from '@/hooks/use-open-screen';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import type { TrainerAccount } from '@/lib/api/trainer-accounts';
import { wordLines } from '@/lib/word-lines';

import { useTrainerList } from '@/hooks/use-trainer-list';

// The canvas draws each trainer as a 96 square with rounded corners (radius 16).
const TILE = size.thumbLarge;
const NONE_ICON = 40;
// The link is as tall as its words, so the tap area grows around it to the 44 touch size.
const HEADER_HIT = { top: 12, bottom: 12, left: 12, right: 12 };
/** Enough tile shapes to fill a phone's width while the trainers load. */
const PLACEHOLDER_TILES = 4;

type Trainers = ReturnType<typeof useTrainerList>;

/**
 * The owner's Trainers row on Updates: the trainer accounts as square tiles that swipe sideways,
 * and "See all", which opens the Trainers tab. Squares, not circles, so they are not mistaken for stories.
 */
export function CommunityRow({ edge }: { edge: number }) {
  const list = useTrainerList();
  const trainers = list.trainers ?? [];

  return (
    <View className="gap-sm">
      <RowHeader edge={edge} count={list.state === 'ready' ? trainers.length : undefined} />
      <RowBody list={list} edge={edge} />
    </View>
  );
}

/** The title, and "See all" with the real count once the trainers are in. */
function RowHeader({ edge, count }: { edge: number; count: number | undefined }) {
  const { t } = useTranslation();
  return (
    <View className="flex-row items-center" style={{ paddingHorizontal: edge }}>
      <Eyebrow accessibilityRole="header" className="flex-1 text-eyebrow text-muted">
        {t('community.title')}
      </Eyebrow>
      {count === undefined ? null : (
        <Link href="/members/(trainers)/trainers" onPress={guardLinkPress} asChild>
          <Pressable accessibilityRole="link" hitSlop={HEADER_HIT} className="active:opacity-70">
            <Text className="text-label text-foreground">
              {t('community.seeAll', { count: String(count) })}
            </Text>
          </Pressable>
        </Link>
      )}
    </View>
  );
}

/** The tiles, their shapes while slow, "No trainers yet.", or the problem with Try again (decision 0064). */
function RowBody({ list, edge }: { list: Trainers; edge: number }) {
  const { t } = useTranslation();
  if (list.state === 'shimmer') return <TilePlaceholders edge={edge} />;
  if (list.state === 'problem')
    return (
      <View style={{ paddingHorizontal: edge }}>
        <LoadProblem title={t('community.cantLoad')} onRetry={list.reload} />
      </View>
    );
  if (list.state === 'quiet') return null;
  if (list.trainers?.length === 0) return <NoTrainers edge={edge} />;
  return (
    <FlatList
      horizontal
      data={list.trainers}
      keyExtractor={(trainer) => trainer.id}
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="gap-compact"
      contentContainerStyle={{ paddingHorizontal: edge }}
      renderItem={({ item }) => <TrainerTile trainer={item} />}
    />
  );
}

/** A trainer account's tile: their photo, or the logo when they have none, and the name below. */
function TrainerTile({ trainer }: { trainer: TrainerAccount }) {
  const { t } = useTranslation();
  return (
    <Link href={`/members/member/${trainer.id}`} onPress={guardLinkPress} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('community.open', { name: trainer.name })}
        className="gap-xs active:opacity-70"
        style={{ width: TILE }}
      >
        <LogoAvatar photoUrl={trainer.photoUrl} size={TILE} corner={radius.lg} />
        <Text
          className="text-label text-foreground"
          numberOfLines={wordLines(trainer.name)}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {trainer.name}
        </Text>
      </Pressable>
    </Link>
  );
}

/** With no trainer accounts yet: one empty tile with the people sign, and a muted line below. */
function NoTrainers({ edge }: { edge: number }) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View className="gap-xs" style={{ paddingHorizontal: edge }}>
      <View
        className="items-center justify-center rounded-lg bg-tint"
        style={{ width: TILE, height: TILE }}
      >
        <Icon name="users-three" size={NONE_ICON} color={theme.muted} />
      </View>
      <Text className="text-label font-normal text-muted">{t('community.none')}</Text>
    </View>
  );
}

function TilePlaceholders({ edge }: { edge: number }) {
  return (
    <Skeleton>
      <View className="flex-row gap-compact overflow-hidden" style={{ paddingHorizontal: edge }}>
        {Array.from({ length: PLACEHOLDER_TILES }, (_, index) => (
          <View key={index} className="gap-xs" style={{ width: TILE }}>
            <View style={{ height: TILE }}>
              <SkeletonBlock className="h-full w-full rounded-lg" />
            </View>
            <SkeletonBlock className="h-md w-3/4 rounded-sm" />
          </View>
        ))}
      </View>
    </Skeleton>
  );
}
