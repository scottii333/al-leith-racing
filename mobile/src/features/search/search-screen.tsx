import { Stack, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Platform, Text, View } from 'react-native';

import { spacing } from '@/constants/theme';
import { useOpenWin } from '@/components/wins/open-win';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { getTeam } from '@/lib/data/team';
import { getAllWins } from '@/lib/data/wins';

import { ResultCard } from './result-card';
import { SearchChips } from './search-chips';
import {
  filterResults,
  findResults,
  resultKey,
  type SearchFilter,
  type SearchResult,
} from './search-results';

const GAP = spacing.compact;

/** The Search tab: type in the system's search bar and matching wins and trainers appear as photo cards. */
export function SearchScreen() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SearchFilter>('all');
  // On iPhone the header is see-through, so the page keeps clear of the notch itself. On Android
  // the header is solid and already below the notch, so only the gap is added.
  const safe = useSafePadding({ top: spacing.md, bottom: spacing.xl, side: spacing.edge });
  const padding = Platform.OS === 'ios' ? safe : { ...safe, paddingTop: spacing.md };
  const { width, isTablet } = useScreenSize();
  const columns = isTablet ? 3 : 2;
  const cardWidth =
    (width - padding.paddingLeft - padding.paddingRight - GAP * (columns - 1)) / columns;

  const results = useMemo(
    () =>
      findResults(query, getAllWins(), getTeam(), {
        win: (win) => [
          win.horse,
          t(`wins.${win.key}.venue`),
          t(`wins.${win.key}.race`),
          t(`wins.${win.key}.category`),
        ],
        member: (member) => [
          t(`team.members.${member.key}.name`),
          t(`team.members.${member.key}.role`),
          member.knownFor,
        ],
      }),
    [query, t],
  );
  const shown = filterResults(results, filter);
  const open = useOpenResult();
  const typed = query.trim().length > 0;

  const onType = (text: string) => {
    setQuery(text);
    // A new search starts on All, so a chip chosen earlier never hides fresh results.
    setFilter('all');
  };

  return (
    <>
      <SystemSearchBar onType={onType} />
      {/* A list draws only the cards on screen, so it stays fast as wins and trainers grow. */}
      <FlatList
        key={columns}
        data={shown}
        numColumns={columns}
        keyExtractor={resultKey}
        renderItem={({ item }) => (
          <ResultCard result={item} width={cardWidth} onPress={() => open(item)} />
        )}
        columnWrapperStyle={{ gap: GAP }}
        ItemSeparatorComponent={RowGap}
        ListHeaderComponent={
          results.length > 0 ? (
            <View className="pb-md">
              <SearchChips results={results} value={filter} onChange={setFilter} />
            </View>
          ) : undefined
        }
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

/** A win opens its race report; a trainer opens their sheet, as on the Team tab. */
function useOpenResult() {
  const router = useRouter();
  const openWin = useOpenWin();
  return useCallback(
    (result: SearchResult) => {
      if (result.kind === 'win') openWin(result.win.key);
      else router.push({ pathname: '/trainer/[key]', params: { key: result.member.key } });
    },
    [openWin, router],
  );
}

function RowGap() {
  return <View style={{ height: spacing.lg }} />;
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

/** The phone's own search bar in the header. */
function SystemSearchBar({ onType }: { onType: (text: string) => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <Stack.SearchBar
      placeholder={t('tabs.search')}
      // Android folds the search bar into a header icon; on the Search tab it opens at once,
      // so people can type straight away as on iPhone.
      autoFocus={Platform.OS === 'android'}
      textColor={theme.foreground}
      hintTextColor={theme.muted}
      headerIconColor={theme.foreground}
      onChangeText={(event) => onType(event.nativeEvent.text)}
      onCancelButtonPress={() => onType('')}
    />
  );
}
