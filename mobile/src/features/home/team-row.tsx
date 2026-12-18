import { FlatList, View } from 'react-native';

import { size, spacing } from '@/constants/theme';
import { HomeSection } from '@/features/home/home-section';
import { TeamCard } from '@/features/home/team-card';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { getTeam } from '@/lib/data/team';

/** "The team": portrait cards in a sideways row (six across on tablets). Any card opens the Team tab. */
export function TeamRow() {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  const { isTablet } = useScreenSize();
  const team = getTeam();
  const openTeam = () => openScreen('/team', { navigate: true });

  return (
    <HomeSection
      title={t('home.team.title')}
      action={{ label: t('home.team.all', { count: String(team.length) }), onPress: openTeam }}
      edgeToEdge={!isTablet}
    >
      {isTablet ? (
        <View className="flex-row gap-md">
          {team.slice(0, 6).map((member) => (
            <TeamCard key={member.key} member={member} onPress={openTeam} />
          ))}
        </View>
      ) : (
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
      )}
    </HomeSection>
  );
}
