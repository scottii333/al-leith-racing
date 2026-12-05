import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddPill } from '@/components/ui/add-pill';
import { PageHeader } from '@/components/ui/page-header';
import { SearchBar } from '@/components/ui/search-bar';
import { size, spacing } from '@/constants/theme';
import { SettingsGroup } from '@/features/settings/settings-rows';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';

import { ChoiceChips } from './choice-chips';
import {
  type AdminMember,
  filterMembers,
  getAdminMembers,
  MEMBER_FILTERS,
  type MemberFilter,
  sectionMembers,
} from './member-list';
import { MemberRow } from './member-row';
import { useMemberName } from './use-member-name';

/**
 * Account › Members (system admin only): every account, with search, a filter and Invite. A short
 * list for now; when our server sends hundreds of accounts it becomes a scrolling list that loads in pages.
 */
export function MembersScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const edges = useSafePadding({ top: spacing.sm, side: isTablet ? spacing.xl : spacing.md });
  const nameOf = useMemberName();
  const [filter, setFilter] = useState<MemberFilter>('all');
  const [query, setQuery] = useState('');
  const shown = filterMembers(getAdminMembers(), filter, query, nameOf);

  return (
    <ScrollView
      className="bg-background"
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="never"
      contentContainerClassName="gap-lg self-center tablet:max-w-form"
      contentContainerStyle={{
        ...edges,
        width: '100%',
        paddingBottom: insets.bottom + size.tabBar + spacing.xl,
      }}
    >
      <PageHeader
        title={t('admin.members')}
        backLabel={t('admin.back')}
        fallback="/members/(account)/account"
      />
      <SearchBar placeholder={t('admin.search')} value={query} onChangeText={setQuery} />
      <ChoiceChips
        label={t('admin.filters.label')}
        choices={MEMBER_FILTERS}
        value={filter}
        wordOf={(choice) => t(`admin.filters.${choice}`)}
        onChange={setFilter}
      />
      <View className="flex-row items-center gap-sm">
        <Text className="flex-1 px-xs text-caption text-muted">
          {t('admin.count', { count: String(shown.length) })}
        </Text>
        <AddPill title={t('admin.invite')} onPress={() => router.push('/members/admin-invite')} />
      </View>
      <MemberSections
        members={shown}
        onOpen={(member) => router.push(`/members/admin-member/${member.key}`)}
      />
      {filter !== 'trainer' ? (
        <Text className="px-xs text-caption text-muted">{t('admin.ownersLater')}</Text>
      ) : null}
    </ScrollView>
  );
}

type SectionsProps = { members: readonly AdminMember[]; onOpen: (member: AdminMember) => void };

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
            <MemberRow key={member.key} member={member} onPress={() => onOpen(member)} />
          ))}
        </SettingsGroup>
      ))}
    </>
  );
}
