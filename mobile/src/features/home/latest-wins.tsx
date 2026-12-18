import { FlatList, View } from 'react-native';

import { size, spacing } from '@/constants/theme';
import { HomeSection } from '@/features/home/home-section';
import { RESULT_COUNT } from '@/features/home/latest-results';
import { WinCard } from '@/features/home/win-card';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { getLatestUaeWins } from '@/lib/data/wins';

/** How many wins the row holds, after the ones already in the big card above. */
const ROW_COUNT = 5;

/** "Latest wins": a sideways row on phones, three columns on tablets. "See all" opens Wins. */
export function LatestWins() {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  const { isTablet } = useScreenSize();
  const wins = getLatestUaeWins(ROW_COUNT, RESULT_COUNT);

  return (
    <HomeSection
      title={t('home.latestWins')}
      action={{
        label: t('home.seeAll'),
        onPress: () => openScreen('/achievements', { navigate: true }),
      }}
      edgeToEdge={!isTablet}
    >
      {isTablet ? (
        <View className="flex-row gap-lg">
          {wins.slice(0, 3).map((win) => (
            <WinCard key={win.key} win={win} />
          ))}
        </View>
      ) : (
        <FlatList
          horizontal
          data={wins}
          keyExtractor={(win) => win.key}
          renderItem={({ item }) => <WinCard win={item} width={size.winCard} />}
          ItemSeparatorComponent={() => <View style={{ width: spacing.compact }} />}
          // Android's default hides cards it thinks are off screen; in a sideways row inside the page it
          // can leave a photo blank until the row is scrolled.
          removeClippedSubviews={false}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: spacing.edge }}
        />
      )}
    </HomeSection>
  );
}
