import { type NativeStackNavigationProp, Stack, useNavigation } from 'expo-router';
import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Keyboard, Platform, Text, View } from 'react-native';
import type { SearchBarCommands } from 'react-native-screens';

import { spacing } from '@/constants/theme';
import { useOpenWin } from '@/components/wins/open-win';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { getTeam } from '@/lib/data/team';
import { getAllWins } from '@/lib/data/wins';

import { QuickPicksView } from './quick-picks-view';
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

/**
 * Search: before typing, quick picks to tap; while typing, matching wins and trainers as photo
 * cards.
 */
export function SearchScreen() {
  const { t } = useTranslation();
  const searchBar = useRef<SearchBarCommands>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SearchFilter>('all');
  const { padding, columns, cardWidth } = useResultGrid();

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

  const onPick = (words: string) => {
    // Setting the text by code does not tell the screen on iPhone, so the search runs here too.
    searchBar.current?.setText(words);
    onType(words);
    // Puts the keyboard away so the results are in view.
    searchBar.current?.blur();
  };

  return (
    <>
      <SystemSearchBar searchBar={searchBar} onType={onType} />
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
            <QuickPicksView onPick={onPick} />
          )
        }
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={padding}
      />
    </>
  );
}

/** The list's padding and how many cards fit in a row: two on phones, three on tablets. */
function useResultGrid() {
  // iPhone moves the list clear of its see-through header and the home bar itself; Android's header
  // is solid and already below the notch. So only the gaps and the sides are added here.
  const safe = useSafePadding({ top: spacing.md, bottom: spacing.xl, side: spacing.edge });
  const padding = {
    ...safe,
    paddingTop: spacing.md,
    paddingBottom: Platform.OS === 'ios' ? spacing.xl : safe.paddingBottom,
  };
  const { width, isTablet } = useScreenSize();
  const columns = isTablet ? 3 : 2;
  const cardWidth =
    (width - padding.paddingLeft - padding.paddingRight - GAP * (columns - 1)) / columns;
  return { padding, columns, cardWidth };
}

/** A win opens its race report; a trainer opens their sheet, as on the Team tab. */
function useOpenResult() {
  const openScreen = useOpenScreen();
  const openWin = useOpenWin();
  return useCallback(
    (result: SearchResult) => {
      // Otherwise the phone brings the keyboard back over the results when people come Back.
      Keyboard.dismiss();
      if (result.kind === 'win') openWin(result.win.key);
      else openScreen({ pathname: '/trainer/[key]', params: { key: result.member.key } });
    },
    [openWin, openScreen],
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

type SystemSearchBarProps = {
  searchBar: RefObject<SearchBarCommands | null>;
  onType: (text: string) => void;
};

/** The phone's own search bar in the header. Its hint is the screen's only "Search". */
function SystemSearchBar({ searchBar, onType }: SystemSearchBarProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<Record<string, undefined>>>();
  const focusedOnce = useRef(false);
  // Search is opened on purpose, so the box is ready to type in. Only on opening: coming Back from a result keeps the results in view.
  useEffect(
    () =>
      navigation.addListener('transitionEnd', (event) => {
        if (event.data.closing || focusedOnce.current) return;
        focusedOnce.current = true;
        searchBar.current?.focus();
      }),
    [navigation, searchBar],
  );
  return (
    <Stack.SearchBar
      ref={searchBar}
      // Keeps Back on screen while typing, so leaving Search is one tap.
      hideNavigationBar={false}
      placeholder={t('tabs.search')}
      autoFocus
      textColor={theme.foreground}
      hintTextColor={theme.muted}
      headerIconColor={theme.foreground}
      onChangeText={(event) => onType(event.nativeEvent.text)}
      onCancelButtonPress={() => onType('')}
    />
  );
}
