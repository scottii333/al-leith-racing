import { Pressable, Text, View } from 'react-native';

import { InitialsAvatar } from '@/components/ui/initials-avatar';
import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { spacing } from '@/constants/theme';
import { pluralForm } from '@/features/races/race-text';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { loadState } from '@/lib/api/load-state';
import { useViewers, type Viewer } from '@/lib/api/update-views';

const SHOWN_FACES = 3;

type SeenByProps = {
  postKey: string;
  author: string;
  edge: number;
  /** False while the update is scrolled away, so a long feed only asks for the updates on screen. */
  onScreen?: boolean;
};

/**
 * "Seen by 2 members" under an update, with their initials, from our server. Only the trainer who
 * posted it sees this; tapping opens who watched and when (decision 0034).
 */
export function SeenBy({ postKey, author, edge, onScreen = true }: SeenByProps) {
  const seen = useViewers({ id: postKey, trainerId: author }, onScreen);
  const slow = useSlowWait(seen.waiting);
  const state = loadState({ loaded: seen.viewers !== undefined, slow, failed: seen.failed });
  // A removed update or a refusal has nothing to show, and Try again could never help.
  if (!seen.allowed || seen.deadEnd) return null;
  if (state === 'shimmer') return <SeenByShape edge={edge} />;
  if (state === 'problem') return <SeenByProblem edge={edge} onRetry={seen.reload} />;
  // The row keeps its height until the answer comes, so the words under it never jump.
  if (!seen.viewers) return <View className="min-h-touch" />;
  return <SeenByLine postKey={postKey} viewers={seen.viewers} edge={edge} />;
}

function SeenByLine({
  postKey,
  viewers,
  edge,
}: {
  postKey: string;
  viewers: readonly Viewer[];
  edge: number;
}) {
  const { t, language } = useTranslation();
  const openScreen = useOpenScreen();
  const label =
    viewers.length === 0
      ? t('seenBy.none')
      : t(`seenBy.count.${pluralForm(viewers.length, language)}`, {
          count: String(viewers.length),
        });

  return (
    <Pressable
      accessibilityRole="button"
      // The initials are only decoration; the screen reader says the count alone.
      accessibilityLabel={label}
      accessibilityState={{ disabled: viewers.length === 0 }}
      disabled={viewers.length === 0}
      onPress={() => openScreen(`/members/seen/${postKey}`)}
      className="min-h-touch flex-row items-center gap-sm active:opacity-70"
      style={{ paddingHorizontal: edge }}
    >
      {viewers.length > 0 ? (
        <View className="flex-row" accessible={false}>
          {viewers.slice(0, SHOWN_FACES).map((viewer, index) => (
            <InitialsAvatar
              key={viewer.id}
              name={viewer.name}
              photoUrl={viewer.photoUrl}
              size={spacing.lg}
              className="border-2 border-background"
              style={{ marginStart: index === 0 ? 0 : -8 }}
              textClassName="text-caption font-semibold"
              textStyle={{ fontSize: 9 }}
            />
          ))}
        </View>
      ) : null}
      <Text className="text-caption text-muted">{label}</Text>
    </Pressable>
  );
}

/** The line's shape while who watched is still loading (decision 0064). */
function SeenByShape({ edge }: { edge: number }) {
  return (
    <View className="min-h-touch justify-center" style={{ paddingHorizontal: edge }}>
      <Skeleton>
        <SkeletonBlock className="h-compact w-1/3 rounded-sm" />
      </Skeleton>
    </View>
  );
}

/** A short line in the card instead of a full problem box, so one failed answer never crowds the feed. */
function SeenByProblem({ edge, onRetry }: { edge: number; onRetry: () => unknown }) {
  const { t } = useTranslation();
  const problem = t('seenBy.cantLoad');
  const retry = t('loadProblem.retry');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${problem}, ${retry}`}
      onPress={() => void onRetry()}
      className="min-h-touch flex-row items-center gap-sm active:opacity-70"
      style={{ paddingHorizontal: edge }}
    >
      <Text className="text-caption text-muted">{problem}</Text>
      <Text className="text-caption font-semibold text-primary">{retry}</Text>
    </Pressable>
  );
}
