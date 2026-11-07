import { Link } from 'expo-router';
import { FlatList, Pressable, Text, View } from 'react-native';

import { radius, size, spacing } from '@/constants/theme';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { useTranslation } from '@/i18n';
import { type CommunityPerson, getCommunity } from '@/lib/data/community';

const CARD_WIDTH = size.thumbLarge + spacing.sm;
const CARD_PHOTO = size.thumbLarge + spacing.xl;

/**
 * Home's Community row: everyone in the club as photo cards that swipe sideways, and "See all".
 * Cards, not circles, so they are not mistaken for stories.
 */
export function CommunityRow({ edge }: { edge: number }) {
  const { t } = useTranslation();
  const people = getCommunity();

  return (
    <View className="gap-sm">
      <View className="flex-row items-center" style={{ paddingHorizontal: edge }}>
        <Text className="flex-1 text-eyebrow uppercase tracking-widest text-muted">
          {t('community.title')}
        </Text>
        <Link href="/members/community" asChild>
          <Pressable
            accessibilityRole="link"
            className="min-h-touch justify-center active:opacity-70"
          >
            <Text className="text-label text-primary">
              {t('community.seeAll', { count: String(people.length) })}
            </Text>
          </Pressable>
        </Link>
      </View>
      <FlatList
        horizontal
        data={people}
        keyExtractor={(person) => person.member.key}
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-compact"
        contentContainerStyle={{ paddingHorizontal: edge }}
        renderItem={({ item }) => <PersonCard person={item} />}
      />
    </View>
  );
}

function PersonCard({ person }: { person: CommunityPerson }) {
  const { t } = useTranslation();
  const name = t(`team.members.${person.member.key}.name`);
  return (
    <Link href={`/members/member/${person.member.key}`} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('community.open', { name })}
        className="gap-xs active:opacity-70"
        style={{ width: CARD_WIDTH }}
      >
        <TrainerPhoto
          member={person.member}
          size={CARD_WIDTH}
          height={CARD_PHOTO}
          corner={radius.lg}
        />
        <Text className="text-label text-foreground" numberOfLines={1}>
          {name}
        </Text>
        <Text className="text-caption text-muted" numberOfLines={1}>
          {t(`community.roles.${person.role}`)}
        </Text>
      </Pressable>
    </Link>
  );
}
