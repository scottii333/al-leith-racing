import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { pluralForm } from '@/features/races/race-text';
import { useTranslation } from '@/i18n';
import type { TeamKey } from '@/lib/data/team';
import { useViews } from '@/lib/data/update-views';
import { initials } from '@/lib/initials';
import { ownTrainerKey, useSession } from '@/lib/session';

const SHOWN_FACES = 3;

/**
 * "Seen by 2 members" under an update, with their initials. Only the trainer who posted it sees
 * this; tapping opens who watched and when (decision 0034).
 */
export function SeenBy({
  postKey,
  author,
  edge,
}: {
  postKey: string;
  author: TeamKey;
  edge: number;
}) {
  const { t, language } = useTranslation();
  const router = useRouter();
  const session = useSession();
  const views = useViews(postKey);
  if (!session || ownTrainerKey(session) !== author) return null;

  const label =
    views.length === 0
      ? t('seenBy.none')
      : t(`seenBy.count.${pluralForm(views.length, language)}`, { count: String(views.length) });
  const member = t('members.roles.owner');

  return (
    <Pressable
      accessibilityRole="button"
      // The initials are only decoration; the screen reader says the count alone.
      accessibilityLabel={label}
      accessibilityState={{ disabled: views.length === 0 }}
      disabled={views.length === 0}
      onPress={() => router.push(`/members/seen/${postKey}`)}
      className="min-h-touch flex-row items-center gap-sm active:opacity-70"
      style={{ paddingHorizontal: edge }}
    >
      {views.length > 0 ? (
        <View className="flex-row" accessible={false}>
          {views.slice(0, SHOWN_FACES).map((view, index) => (
            <View
              key={view.id}
              className="h-lg w-lg items-center justify-center rounded-full border-2 border-background bg-primary"
              style={{ marginStart: index === 0 ? 0 : -8 }}
            >
              <Text className="text-caption font-semibold text-on-primary" style={{ fontSize: 9 }}>
                {initials(view.name ?? member)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
      <Text className="text-caption text-muted">{label}</Text>
    </Pressable>
  );
}
