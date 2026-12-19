import { FlatList, View } from 'react-native';

import { size, spacing } from '@/constants/theme';
import { HomeSection } from '@/features/home/home-section';
import { RESULT_COUNT } from '@/features/home/latest-results';
import { WinCard } from '@/features/home/win-card';
import { latestUaeWins } from '@/features/public-content/select-public';
import { usePublicContent } from '@/features/public-content/use-public-content';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useTranslation } from '@/i18n';

/** How many wins the row holds, after the ones already in the big card above. */
const ROW_COUNT = 5;

/** "Latest wins": a sideways row. "See all" opens Wins. */
export function LatestWins() {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  const wins = latestUaeWins(usePublicContent().wins, ROW_COUNT, RESULT_COUNT);

  return (
    <HomeSection
      title={t('home.latestWins')}
      action={{
        label: t('home.seeAll'),
        onPress: () => openScreen('/achievements', { navigate: true }),
      }}
      edgeToEdge
    >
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
    </HomeSection>
  );
}
