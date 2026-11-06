import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Text, View } from 'react-native';

import { StoryCard } from '@/features/home/story-card';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';
import { spacing } from '@/constants/theme';
import { matchesQuery } from '@/lib/search-match';
import { getAllWins, type Win } from '@/lib/data/wins';

/** The Search tab: type in the system's search bar and the matching wins appear. */
export default function SearchScreen() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  // The header is see-through, so the page keeps clear of the notch itself.
  const padding = useSafePadding({ top: spacing.md, bottom: spacing.xl, side: spacing.lg });
  const typed = query.trim().length > 0;

  const results = useMemo(
    () =>
      getAllWins().filter((win) =>
        matchesQuery(
          [
            win.horse,
            t(`wins.${win.key}.venue`),
            t(`wins.${win.key}.race`),
            t(`wins.${win.key}.category`),
          ],
          query,
        ),
      ),
    [query, t],
  );

  return (
    <>
      <Stack.SearchBar
        placeholder={t('tabs.search')}
        onChangeText={(event) => setQuery(event.nativeEvent.text)}
        onCancelButtonPress={() => setQuery('')}
      />
      {/* A list draws only the cards on screen, so it stays fast as the wins grow. */}
      <FlatList
        data={typed ? results : []}
        keyExtractor={(win) => win.key}
        renderItem={({ item }) => <ResultCard win={item} />}
        ItemSeparatorComponent={Gap}
        ListEmptyComponent={
          typed ? (
            <Message
              title={t('search.noResultsTitle')}
              body={t('search.noResultsBody', { query })}
            />
          ) : (
            <Message title={t('tabs.search')} body={t('search.hint')} />
          )
        }
        contentInsetAdjustmentBehavior="never"
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={padding}
      />
    </>
  );
}

function ResultCard({ win }: { win: Win }) {
  const { t } = useTranslation();
  return (
    <StoryCard
      photo={win.photo}
      alt={t(`wins.${win.key}.alt`)}
      title={win.horse}
      chips={[t(`wins.${win.key}.category`), t(`wins.${win.key}.venue`)]}
    />
  );
}

function Gap() {
  return <View style={{ height: spacing.md }} />;
}

function Message({ title, body }: { title: string; body: string }) {
  return (
    <View className="items-center gap-sm pt-xxl">
      <Text accessibilityRole="header" className="text-center text-heading text-foreground">
        {title}
      </Text>
      <Text className="text-center text-body text-muted">{body}</Text>
    </View>
  );
}
