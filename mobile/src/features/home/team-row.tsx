import { FlatList, View } from 'react-native';

import { size, spacing } from '@/constants/theme';
import { HomeSection } from '@/features/home/home-section';
import { TeamCard } from '@/features/home/team-card';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useTranslation } from '@/i18n';
import { usePublicContent } from '@/features/public-content/use-public-content';

/** "The team": portrait cards in a sideways row. Any card opens the Team tab. */
export function TeamRow() {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  const { team } = usePublicContent();
  const openTeam = () => openScreen('/team', { navigate: true });

  return (
    <HomeSection
      title={t('home.team.title')}
      action={{ label: t('home.team.all', { count: String(team.length) }), onPress: openTeam }}
      edgeToEdge
    >
      <FlatList
        horizontal
        data={team}
        keyExtractor={(member) => member.key}
        renderItem={({ item }) => (
          <TeamCard member={item} onPress={openTeam} width={size.teamCard} />
        )}
        ItemSeparatorComponent={() => <View style={{ width: spacing.compact }} />}
        // Android's default hides cards it thinks are off screen; in a sideways row inside the page it
        // can leave a photo blank until the row is scrolled.
        removeClippedSubviews={false}
        // About two cards fit on a phone, so the other photos load as the row is scrolled.
        initialNumToRender={3}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.edge }}
      />
    </HomeSection>
  );
}
