import { Link } from 'expo-router';
import { FlatList, Pressable, Text, View } from 'react-native';

import { InitialsAvatar } from '@/components/ui/initials-avatar';
import { LoadProblem } from '@/components/ui/load-problem';
import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { radius, size, spacing } from '@/constants/theme';
import { guardLinkPress } from '@/hooks/use-open-screen';
import { useTranslation } from '@/i18n';
import type { TrainerAccount } from '@/lib/api/trainer-accounts';
import { wordLines } from '@/lib/word-lines';

import { useTrainerList } from '@/hooks/use-trainer-list';

const CARD_WIDTH = size.thumbLarge + spacing.sm;
const CARD_PHOTO = size.thumbLarge + spacing.xl;
/** Enough card shapes to fill a phone's width while the trainers load. */
const PLACEHOLDER_CARDS = 4;

type Trainers = ReturnType<typeof useTrainerList>;

/**
 * The owner's Trainers row on Updates: the trainer accounts as cards that swipe sideways, and "See
 * all", which opens the Trainers tab. Cards, not circles, so they are not mistaken for stories.
 */
export function CommunityRow({ edge }: { edge: number }) {
  const list = useTrainerList();
  const trainers = list.trainers ?? [];
  // With no trainer accounts there is nothing to show, so the row steps aside for the updates.
  if (list.state === 'ready' && trainers.length === 0) return null;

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
    <View className="min-h-touch flex-row items-center" style={{ paddingHorizontal: edge }}>
      <Text
        accessibilityRole="header"
        className="flex-1 text-eyebrow uppercase tracking-widest text-muted"
      >
        {t('community.title')}
      </Text>
      {count === undefined ? null : (
        <Link href="/members/(trainers)/trainers" onPress={guardLinkPress} asChild>
          <Pressable
            accessibilityRole="link"
            className="min-h-touch justify-center active:opacity-70"
          >
            <Text className="text-label text-primary">
              {t('community.seeAll', { count: String(count) })}
            </Text>
          </Pressable>
        </Link>
      )}
    </View>
  );
}

/** The cards, their shapes while slow, or the problem with Try again (decision 0064). */
function RowBody({ list, edge }: { list: Trainers; edge: number }) {
  const { t } = useTranslation();
  if (list.state === 'shimmer') return <CardPlaceholders edge={edge} />;
  if (list.state === 'problem')
    return (
      <View style={{ paddingHorizontal: edge }}>
        <LoadProblem title={t('community.cantLoad')} onRetry={list.reload} />
      </View>
    );
  if (list.state === 'quiet') return null;
  return (
    <FlatList
      horizontal
      data={list.trainers}
      keyExtractor={(trainer) => trainer.id}
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="gap-compact"
      contentContainerStyle={{ paddingHorizontal: edge }}
      renderItem={({ item }) => <TrainerCard trainer={item} />}
    />
  );
}

/** A trainer account's card: their photo, or their initials when they have none. */
function TrainerCard({ trainer }: { trainer: TrainerAccount }) {
  const { t } = useTranslation();
  return (
    <Link href={`/members/member/${trainer.id}`} onPress={guardLinkPress} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('community.open', { name: trainer.name })}
        className="gap-xs active:opacity-70"
        style={{ width: CARD_WIDTH }}
      >
        <InitialsAvatar
          name={trainer.name}
          photoUrl={trainer.photoUrl}
          size={CARD_WIDTH}
          height={CARD_PHOTO}
          corner={radius.lg}
          textClassName="font-display text-number"
        />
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

function CardPlaceholders({ edge }: { edge: number }) {
  return (
    <Skeleton>
      <View className="flex-row gap-compact overflow-hidden" style={{ paddingHorizontal: edge }}>
        {Array.from({ length: PLACEHOLDER_CARDS }, (_, index) => (
          <View key={index} className="gap-xs" style={{ width: CARD_WIDTH }}>
            <View style={{ height: CARD_PHOTO }}>
              <SkeletonBlock className="h-full w-full rounded-lg" />
            </View>
            <SkeletonBlock className="h-md w-3/4 rounded-sm" />
          </View>
        ))}
      </View>
    </Skeleton>
  );
}
