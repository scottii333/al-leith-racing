import { Link, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { arrowBack, arrowForward } from '@/components/ui/arrow-icons';
import { GlassPill } from '@/components/ui/glass-pill';
import { size, spacing } from '@/constants/theme';
import { pluralForm } from '@/features/races/race-text';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { type CommunityPerson, getCommunity } from '@/lib/data/community';
import { stableHorsesOf } from '@/lib/data/stable-horses';

import { type CommunityFilter, communityChips, filterPeople } from './community-people';

const AVATAR = size.avatar;

/** Everyone in the club: search by name or role, filter by chip, tap a person to open their profile. */
export function CommunityScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const edges = useSafePadding({ top: spacing.sm, side: isTablet ? spacing.xl : spacing.md });
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<CommunityFilter>('all');
  const people = getCommunity();
  const textsOf = (person: CommunityPerson) => [
    t(`team.members.${person.member.key}.name`),
    t(`team.members.${person.member.key}.role`),
  ];
  const shown = filterPeople(people, filter, query, textsOf);

  return (
    <FlatList
      className="bg-background"
      data={shown}
      keyExtractor={(person) => person.member.key}
      renderItem={({ item }) => <PersonRow person={item} />}
      ItemSeparatorComponent={() => <View className="h-hair bg-hairline" />}
      ListHeaderComponent={
        <CommunityHeader
          query={query}
          onQuery={setQuery}
          filter={filter}
          onFilter={setFilter}
          people={people}
        />
      }
      ListEmptyComponent={
        <Text className="pt-md text-body text-muted">{t('community.empty')}</Text>
      }
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentInsetAdjustmentBehavior="never"
      contentContainerClassName="self-center tablet:max-w-form"
      contentContainerStyle={{
        width: '100%',
        paddingTop: edges.paddingTop,
        paddingLeft: edges.paddingLeft,
        paddingRight: edges.paddingRight,
        paddingBottom: insets.bottom + size.tabBar + spacing.xl,
      }}
    />
  );
}

type HeaderProps = {
  query: string;
  onQuery: (text: string) => void;
  filter: CommunityFilter;
  onFilter: (filter: CommunityFilter) => void;
  people: readonly CommunityPerson[];
};

function CommunityHeader({ query, onQuery, filter, onFilter, people }: HeaderProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const theme = useTheme();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/members/home'));

  return (
    <View className="gap-md pb-md">
      <View className="flex-row items-center gap-compact">
        <GlassPill label={t('community.back')} icon={arrowBack()} onPress={back} />
        <Text accessibilityRole="header" className="flex-1 font-display text-hero text-foreground">
          {t('community.title')}
        </Text>
      </View>
      <View className="min-h-control flex-row items-center gap-sm rounded-full border border-hairline bg-surface px-md">
        <SymbolView
          name={{ ios: 'magnifyingglass', android: 'search' }}
          size={18}
          tintColor={theme.muted}
        />
        <TextInput
          accessibilityLabel={t('community.search')}
          placeholder={t('community.search')}
          placeholderTextColor={theme.muted}
          value={query}
          onChangeText={onQuery}
          autoCorrect={false}
          returnKeyType="search"
          className="flex-1 py-sm text-body text-foreground"
        />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityLabel={t('community.filters.label')}
        contentContainerClassName="gap-sm"
      >
        {communityChips(people).map(({ filter: chip, count }) => {
          const on = chip === filter;
          return (
            <Pressable
              key={chip}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => onFilter(chip)}
              className={`min-h-touch justify-center rounded-full px-md active:opacity-70 ${on ? 'bg-foreground' : 'border border-hairline bg-surface'}`}
            >
              <Text className={`text-label ${on ? 'text-background' : 'text-foreground'}`}>
                {t(`community.filters.${chip}`, { count: String(count) })}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** Photo, name, role and how many horses; opens the person's profile. */
function PersonRow({ person }: { person: CommunityPerson }) {
  const { t, language } = useTranslation();
  const theme = useTheme();
  const { key } = person.member;
  const name = t(`team.members.${key}.name`);
  const horses = stableHorsesOf(key).length;

  return (
    <Link href={`/members/member/${key}`} asChild>
      <Pressable
        // Home has rows with the same label underneath, so screen tests tap this unique id.
        testID={`community-person-${key}`}
        accessibilityRole="button"
        accessibilityLabel={t('community.open', { name })}
        className="min-h-touch flex-row items-center gap-compact py-compact active:opacity-70"
      >
        <TrainerPhoto member={person.member} size={AVATAR} corner={AVATAR / 2} />
        <View className="flex-1">
          <Text className="text-label text-foreground" numberOfLines={1}>
            {name}
          </Text>
          <Text className="text-caption text-muted" numberOfLines={1}>
            {`${t(`team.members.${key}.role`)} · ${t(`horses.count.${pluralForm(horses, language)}`, { count: String(horses) })}`}
          </Text>
        </View>
        <SymbolView name={arrowForward()} size={14} weight="semibold" tintColor={theme.muted} />
      </Pressable>
    </Link>
  );
}
