import { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ErrorText } from '@/components/ui/error-text';
import { fieldBoxClass, fieldBoxStyle } from '@/components/ui/field-box';
import { FormScroll, type FormScrollRef } from '@/components/ui/form-scroll';
import { Icon } from '@/components/ui/icon';
import { SaveProblemText } from '@/components/ui/save-problem-text';
import { PopupHost } from '@/components/ui/popup-host';
import { SheetHeader } from '@/components/ui/sheet-header';
import { spacing } from '@/constants/theme';
import { AddHorseForm } from '@/features/horses/add-horse-sheet';
import { HorsePicker } from '@/features/horses/horse-picker';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { type ServerHorse, toStableHorses } from '@/lib/api/horses';
import type { Loadable } from '@/lib/api/load-state';
import type { StableHorse } from '@/lib/data/stable-horses';

import { RaceFields, type RaceFieldsProps } from './race-fields';
import type { RaceSaveLine } from './race-form-outcome';
import { type RaceEditing, useRaceForm } from './use-race-form';

type AddRaceSheetProps = {
  visible: boolean;
  /** The trainer's own horses from our server: the picker shows them, and Add sends the chosen one's id. */
  horses: readonly ServerHorse[];
  /** Where the horses stand, as they come from our server. */
  horseLoad: Loadable;
  onClose: () => void;
  /** The race to edit, filled in; leave out for Add a race. */
  editing?: RaceEditing;
};

/**
 * Add a race: one of your own horses, the race name, racecourse and date (required), and the
 * time, distance and class (optional). Approved in the 2026-11-09 preview (decision 0032).
 */
export function AddRaceSheet({ visible, horses, horseLoad, onClose, editing }: AddRaceSheetProps) {
  const { form, set, problems, line, save, cancel, changed } = useRaceForm(
    horses,
    onClose,
    editing,
  );
  const pictured = useMemo(() => toStableHorses(horses), [horses]);
  const [picking, setPicking] = useState(false);
  const [adding, setAdding] = useState(false);
  // Android's Back (and the swipe down) leaves the new horse first, then the horse list, then the form.
  const back = adding ? () => setAdding(false) : picking ? () => setPicking(false) : cancel;
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={back}
    >
      {/* Its own safe area, so the bottom gap is the home bar only, not the tab bar the sheet covers. */}
      <SafeAreaProvider>
        {adding ? (
          <AddHorseForm horses={horses} onClose={() => setAdding(false)} />
        ) : (
          <SheetBody
            horses={pictured}
            horseLoad={horseLoad}
            form={form}
            set={set}
            problems={problems}
            line={line}
            save={save}
            cancel={cancel}
            picking={picking}
            setPicking={setPicking}
            addHorse={() => setAdding(true)}
            editing={editing !== undefined}
            changed={changed}
          />
        )}
      </SafeAreaProvider>
    </Modal>
  );
}

type SheetBodyProps = RaceFieldsProps & {
  horses: readonly StableHorse[];
  horseLoad: Loadable;
  line: RaceSaveLine | undefined;
  /** Returns the wait for our server, so Add shows a spinner and ignores a second tap. */
  save: () => Promise<void>;
  cancel: () => void;
  picking: boolean;
  setPicking: (picking: boolean) => void;
  /** Opens the Add horse form from the empty horse list. */
  addHorse: () => void;
  /** Edit race: its own title and Save, which stays off until a box changes. */
  editing: boolean;
  changed: boolean;
};

/** The form, or the horse page while a horse is being chosen. */
function SheetBody(props: SheetBodyProps) {
  const { horses, horseLoad, form, set, problems, line, save, cancel, picking, setPicking } = props;
  const { editing, changed } = props;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const scroll = useRef<FormScrollRef>(null);

  // The line sits above the boxes, so on a small phone with the keyboard up it is brought into view.
  useEffect(() => {
    if (line) scroll.current?.scrollTo({ y: 0, animated: true });
  }, [line]);

  if (picking) {
    return (
      <HorsePicker
        horses={horses}
        load={horseLoad}
        value={form.horseKey}
        onPick={(key) => {
          set('horseKey', key);
          setPicking(false);
        }}
        onClose={() => setPicking(false)}
        onAdd={props.addHorse}
      />
    );
  }
  return (
    <PopupHost className="flex-1 bg-background">
      <SheetHeader
        title={t(editing ? 'race.edit' : 'trainerRaces.form.title')}
        cancel={t('trainerRaces.form.cancel')}
        onCancel={cancel}
        action={t(editing ? 'admin.save' : 'trainerRaces.form.save')}
        onAction={save}
        actionTestID="add-race-save"
        actionOff={editing && !changed}
      />
      <FormScroll
        ref={scroll}
        contentContainerClassName="gap-md self-center px-md pt-sm tablet:max-w-form"
        contentContainerStyle={{ width: '100%', paddingBottom: insets.bottom + spacing.xl }}
      >
        <RaceSaveText line={line} />
        <HorseField
          name={horses.find((horse) => horse.key === form.horseKey)?.name}
          error={problems.includes('horse') ? t('trainerRaces.errors.horse') : undefined}
          onPress={() => setPicking(true)}
        />
        <RaceFields form={form} set={set} problems={problems} />
      </FormScroll>
    </PopupHost>
  );
}

/** The Horse row: it opens our own horse sheet instead of a dropdown. */
function HorseField({
  name,
  error,
  onPress,
}: {
  name?: string;
  error?: string;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const shown = name ?? t('horsePicker.title');
  const box = { error: Boolean(error) };
  return (
    <View className="gap-xs">
      <Text className="text-label text-foreground">{t('trainerRaces.form.horse')}</Text>
      <Pressable
        testID="add-race-horse"
        accessibilityRole="button"
        accessibilityLabel={`${t('trainerRaces.form.horse')}: ${shown}`}
        accessibilityHint={error}
        onPress={onPress}
        className={`flex-row items-center active:opacity-70 ${fieldBoxClass(box)}`}
        style={fieldBoxStyle(box, theme)}
      >
        <Text
          numberOfLines={1}
          className={`flex-1 text-body ${name ? 'text-foreground' : 'text-muted'}`}
        >
          {shown}
        </Text>
        <Icon name="caret-up-down" size={16} color={theme.foreground} />
      </Pressable>
      <ErrorText text={error} />
    </View>
  );
}

/** The line over the boxes: the race is already added, or why our server did not keep it. */
function RaceSaveText({ line }: { line: RaceSaveLine | undefined }) {
  const { t } = useTranslation();
  if (line === 'duplicate') return <ErrorText text={t('trainerRaces.errors.duplicate')} />;
  return <SaveProblemText problem={line} />;
}
