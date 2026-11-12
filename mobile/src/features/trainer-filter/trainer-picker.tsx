import { useMemo, useState } from 'react';
import { FlatList, Modal, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SearchBar } from '@/components/ui/search-bar';
import { spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';
import { getTeam, type TeamKey, type TeamMember } from '@/lib/data/team';
import { matchesQuery } from '@/lib/search-match';
import {
  allState,
  appliedTrainers,
  byLetter,
  rememberTrainers,
  toggleTrainer,
} from '@/lib/trainer-choice';

import { AllRow, PickerTop, TrainerRow, UnseenRow } from './trainer-picker-rows';

/** What Apply hands back: the trainers (empty means every trainer) and the Unseen box. */
export type PickerChoice = { trainers: TeamKey[]; onlyUnseen: boolean };

type TrainerPickerProps = {
  visible: boolean;
  /** "many": tick boxes and All trainers (Updates, Horses). "one": round buttons (Races). */
  mode: 'many' | 'one';
  chosen: readonly TeamKey[];
  /** Shows the "Only unseen updates" box when given (Updates only). */
  onlyUnseen?: boolean;
  onApply: (choice: PickerChoice) => void;
  onClose: () => void;
};

type Row = { kind: 'letter'; letter: string } | { kind: 'trainer'; member: TeamMember };

/**
 * The full-screen trainer list from the approved preview: Close, Apply, search, then every
 * trainer A to Z. Nothing changes until Apply.
 */
export function TrainerPicker(props: TrainerPickerProps) {
  return (
    <Modal
      visible={props.visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={props.onClose}
    >
      {/* Mounted only while open, so each opening starts from what is applied now. */}
      {props.visible ? <PickerPage {...props} /> : null}
    </Modal>
  );
}

/** The choices while the page is open, and the A to Z rows that match the search. */
function usePickerDraft(mode: 'many' | 'one', chosen: readonly TeamKey[], onlyUnseen?: boolean) {
  const { t, language } = useTranslation();
  const team = getTeam();
  const [draft, setDraft] = useState<TeamKey[]>(
    mode === 'many' && chosen.length === 0 ? team.map((member) => member.key) : [...chosen],
  );
  const [unseen, setUnseen] = useState(onlyUnseen ?? false);
  const [query, setQuery] = useState('');
  const rows = useMemo(() => {
    const nameOf = (member: TeamMember) => t(`team.members.${member.key}.name`);
    const found = team.filter((member) =>
      matchesQuery([nameOf(member), t(`team.members.${member.key}.role`)], query),
    );
    return byLetter(found, nameOf, language).flatMap<Row>((section) => [
      { kind: 'letter', letter: section.letter },
      ...section.items.map((member) => ({ kind: 'trainer' as const, member })),
    ]);
    // `t` follows `language`, which is listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [team, query, language]);
  return { draft, setDraft, unseen, setUnseen, query, setQuery, rows };
}

function PickerPage({ mode, chosen, onlyUnseen, onApply, onClose }: TrainerPickerProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.md });
  const team = getTeam();
  const { draft, setDraft, unseen, setUnseen, query, setQuery, rows } = usePickerDraft(
    mode,
    chosen,
    onlyUnseen,
  );
  const apply = () => {
    const trainers = mode === 'many' ? appliedTrainers(draft, team.length) : draft;
    rememberTrainers(trainers);
    onApply({ trainers, onlyUnseen: unseen });
  };
  // Races need one trainer; the other lists may apply with every trainer.
  const canApply = mode === 'many' || draft.length > 0;
  const pick = (key: TeamKey) => setDraft(mode === 'one' ? [key] : toggleTrainer(draft, key));

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top + spacing.sm }}>
      <PickerTop
        title={t(mode === 'one' ? 'trainerFilter.oneTitle' : 'trainerFilter.title')}
        canApply={canApply}
        onApply={apply}
        onClose={onClose}
        edge={paddingLeft}
      />
      <FlatList
        data={rows}
        keyExtractor={(row) => (row.kind === 'letter' ? `letter-${row.letter}` : row.member.key)}
        // A thin line under each trainer, not under the letters.
        ItemSeparatorComponent={({ leadingItem }: { leadingItem: Row }) =>
          leadingItem.kind === 'trainer' ? <View className="h-hair bg-hairline" /> : null
        }
        renderItem={({ item }) =>
          item.kind === 'letter' ? (
            <Text className="pt-md text-eyebrow uppercase tracking-widest text-muted">
              {item.letter}
            </Text>
          ) : (
            <TrainerRow
              member={item.member}
              mode={mode}
              ticked={draft.includes(item.member.key)}
              onPress={() => pick(item.member.key)}
            />
          )
        }
        ListHeaderComponent={
          <View className="gap-sm pb-xs">
            <SearchBar
              placeholder={t('trainerFilter.search')}
              value={query}
              onChangeText={setQuery}
            />
            {onlyUnseen === undefined ? null : (
              <UnseenRow on={unseen} onPress={() => setUnseen(!unseen)} />
            )}
            {mode === 'many' && query === '' ? (
              <AllRow
                state={allState(draft, team.length)}
                onPress={() =>
                  setDraft(draft.length >= team.length ? [] : team.map((member) => member.key))
                }
              />
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <Text className="pt-md text-body text-muted">{t('trainerFilter.empty')}</Text>
        }
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{
          paddingLeft,
          paddingRight,
          paddingBottom: insets.bottom + spacing.xl,
        }}
      />
    </View>
  );
}
