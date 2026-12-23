import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddPill } from '@/components/ui/add-pill';
import { LoadProblem } from '@/components/ui/load-problem';
import { PageHeader } from '@/components/ui/page-header';
import { pullDownControl } from '@/components/ui/pull-down';
import { SearchBar } from '@/components/ui/search-bar';
import { AndroidStatusBarStrip } from '@/components/ui/status-bar-strip';
import { size, spacing } from '@/constants/theme';
import { SettingsGroup } from '@/features/settings/settings-rows';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { loadState, type LoadState } from '@/lib/api/load-state';
import { type Account, useMembers } from '@/lib/api/members';

import { ChoiceChips } from './choice-chips';
import { filterMembers, MEMBER_FILTERS, type MemberFilter, sectionMembers } from './member-list';
import { MemberListShapes } from './member-list-shapes';
import { MemberRow } from './member-row';

const NONE: readonly Account[] = [];

/**
 * Account › Members (system admin only): every account from our server, with search, a filter and
 * Invite. Tens of accounts come in one answer, so a plain scrolling page is enough.
 */
export function MembersScreen() {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  const insets = useSafeAreaInsets();
  const edges = useSafePadding({ top: spacing.sm, side: spacing.md });
  const server = useMembers();
  const slow = useSlowWait(server.waiting);
  const state = loadState({ loaded: server.members !== undefined, slow, failed: server.failed });
  const [filter, setFilter] = useState<MemberFilter>('all');
  const [query, setQuery] = useState('');
  const pull = usePullRefresh(server.reload, false);
  const shown = filterMembers(server.members ?? NONE, filter, query);

  return (
    <>
      <ScrollView
        className="bg-background"
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="never"
        contentContainerClassName="gap-lg self-center"
        contentContainerStyle={{
          ...edges,
          width: '100%',
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
        }}
        refreshControl={pullDownControl(state === 'ready' ? pull : undefined)}
      >
        <PageHeader
          title={t('admin.members')}
          backLabel={t('admin.back')}
          fallback="/members/(account)/account"
        />
        {state === 'problem' ? (
          <LoadProblem title={t('admin.cantLoad')} onRetry={server.reload} />
        ) : (
          <>
            <SearchBar placeholder={t('admin.search')} value={query} onChangeText={setQuery} />
            <ChoiceChips
              label={t('admin.filters.label')}
              choices={MEMBER_FILTERS}
              value={filter}
              wordOf={(choice) => t(`admin.filters.${choice}`)}
              onChange={setFilter}
            />
            <CountRow count={state === 'ready' ? shown.length : undefined} />
            {state === 'ready' && server.failed ? (
              <Text className="px-xs text-caption text-muted">{t('loadProblem.savedNote')}</Text>
            ) : null}
            {state === 'ready' ? (
              <MemberSections
                members={shown}
                onOpen={(member) => openScreen(`/members/admin-member/${member.id}`)}
              />
            ) : (
              <NotLoaded state={state} />
            )}
          </>
        )}
      </ScrollView>
      <AndroidStatusBarStrip />
    </>
  );
}

/** What stands in for the list before it loads: nothing for 0.3 seconds, then the shapes. */
function NotLoaded({ state }: { state: LoadState }) {
  return state === 'shimmer' ? <MemberListShapes /> : null;
}

/** The count and Invite; while loading the row keeps its height but shows neither, as the canvas does. */
function CountRow({ count }: { count: number | undefined }) {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  if (count === undefined) return <View className="min-h-touch" />;
  return (
    <View className="flex-row items-center gap-sm">
      <Text className="flex-1 px-xs text-caption text-muted">
        {t('admin.count', { count: String(count) })}
      </Text>
      <AddPill title={t('admin.invite')} onPress={() => openScreen('/members/admin-invite')} />
    </View>
  );
}

type SectionsProps = { members: readonly Account[]; onOpen: (member: Account) => void };

function MemberSections({ members, onOpen }: SectionsProps) {
  const { t } = useTranslation();
  const sections = sectionMembers(members);
  if (sections.length === 0) {
    return <Text className="text-body text-muted">{t('admin.noMatch')}</Text>;
  }
  return (
    <>
      {sections.map(({ section, members: inSection }) => (
        <SettingsGroup key={section} title={t(`admin.sections.${section}`)}>
          {inSection.map((member) => (
            <MemberRow key={member.id} member={member} onPress={() => onOpen(member)} />
          ))}
        </SettingsGroup>
      ))}
    </>
  );
}
