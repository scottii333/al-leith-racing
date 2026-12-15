import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ErrorText } from '@/components/ui/error-text';
import { DateField } from '@/components/ui/date-field';
import { SheetHeader } from '@/components/ui/sheet-header';
import { TextField } from '@/components/ui/text-field';
import { spacing } from '@/constants/theme';
import { HorsePicker } from '@/features/horses/horse-picker';
import { useNextField } from '@/hooks/use-next-field';
import { useTranslation } from '@/i18n';
import type { Loadable } from '@/lib/api/load-state';
import type { StableHorse } from '@/lib/data/stable-horses';
import { RACE_LIMITS, type RaceProblem } from '@/lib/data/trainer-races';

import { type RaceForm, useRaceForm } from './use-race-form';

type AddRaceSheetProps = {
  visible: boolean;
  horses: readonly StableHorse[];
  /** Where the horses stand, as they come from our server. */
  horseLoad: Loadable;
  onClose: () => void;
};

/**
 * Add a race: one of your own horses, the race name, racecourse and date (required), and the
 * time, distance and class (optional). Approved in the 2026-11-09 preview (decision 0032).
 */
export function AddRaceSheet({ visible, horses, horseLoad, onClose }: AddRaceSheetProps) {
  const { form, set, problems, save, cancel } = useRaceForm(horses, onClose);
  const [picking, setPicking] = useState(false);
  return (
    // Android's Back (and the swipe down) leaves the horse list first, then closes the form.
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={picking ? () => setPicking(false) : cancel}
    >
      {/* Its own safe area, so the bottom gap is the home bar only, not the tab bar the sheet covers. */}
      <SafeAreaProvider>
        <SheetBody
          horses={horses}
          horseLoad={horseLoad}
          form={form}
          set={set}
          problems={problems}
          save={save}
          cancel={cancel}
          picking={picking}
          setPicking={setPicking}
        />
      </SafeAreaProvider>
    </Modal>
  );
}

type SheetBodyProps = RaceFieldsProps & {
  horses: readonly StableHorse[];
  horseLoad: Loadable;
  save: () => void;
  cancel: () => void;
  picking: boolean;
  setPicking: (picking: boolean) => void;
};

/** The form, or the horse page while a horse is being chosen. */
function SheetBody(props: SheetBodyProps) {
  const { horses, horseLoad, form, set, problems, save, cancel, picking, setPicking } = props;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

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
      />
    );
  }
  return (
    <KeyboardAvoidingView className="flex-1 bg-background" behavior="padding">
      <SheetHeader
        title={t('trainerRaces.form.title')}
        cancel={t('trainerRaces.form.cancel')}
        onCancel={cancel}
        action={t('trainerRaces.form.save')}
        onAction={save}
        actionTestID="add-race-save"
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerClassName="gap-md self-center px-md pt-sm tablet:max-w-form"
        contentContainerStyle={{ width: '100%', paddingBottom: insets.bottom + spacing.xl }}
      >
        <HorseField
          name={horses.find((horse) => horse.key === form.horseKey)?.name}
          error={problems.includes('horse') ? t('trainerRaces.errors.horse') : undefined}
          onPress={() => setPicking(true)}
        />
        <RaceFields form={form} set={set} problems={problems} />
      </ScrollView>
    </KeyboardAvoidingView>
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
  const shown = name ?? t('horsePicker.title');
  return (
    <View className="gap-xs">
      <Text className="text-label text-foreground">{t('trainerRaces.form.horse')}</Text>
      <Pressable
        testID="add-race-horse"
        accessibilityRole="button"
        accessibilityLabel={`${t('trainerRaces.form.horse')}: ${shown}`}
        accessibilityHint={error}
        onPress={onPress}
        className={`min-h-control flex-row items-center rounded-full border px-lg active:opacity-70 ${error ? 'border-error' : 'border-border'}`}
      >
        <Text className={`flex-1 text-body ${name ? 'text-foreground' : 'text-muted'}`}>
          {shown}
        </Text>
        <Text className="text-label text-primary">›</Text>
      </Pressable>
      <ErrorText text={error} />
    </View>
  );
}

type RaceFieldsProps = {
  form: RaceForm;
  set: <K extends keyof RaceForm>(key: K, value: RaceForm[K]) => void;
  problems: readonly RaceProblem[];
};

/** The race's own boxes: name, racecourse, date, then the optional time, distance and class. */
function RaceFields({ form, set, problems }: RaceFieldsProps) {
  const { t } = useTranslation();
  // The date and time pickers sit between the two pairs of boxes, so each pair has its own Next.
  const named = useNextField(2);
  const extra = useNextField(2);
  const error = (problem: RaceProblem) =>
    problems.includes(problem) ? t(`trainerRaces.errors.${problem}`) : undefined;
  const optional = (key: 'time' | 'distance' | 'raceClass') =>
    `${t(`trainerRaces.form.${key}`)} ${t('trainerRaces.form.optional')}`;

  return (
    <>
      <TextField
        label={t('trainerRaces.form.race')}
        value={form.race}
        onChangeText={(text) => set('race', text)}
        maxLength={RACE_LIMITS.race}
        {...named(0)}
        error={error('race')}
      />
      <TextField
        label={t('trainerRaces.form.racecourse')}
        value={form.racecourse}
        onChangeText={(text) => set('racecourse', text)}
        maxLength={RACE_LIMITS.racecourse}
        {...named(1)}
        error={error('racecourse')}
      />
      <DateField
        label={t('trainerRaces.form.date')}
        mode="date"
        value={form.date}
        onChange={(date) => set('date', date)}
        placeholder={t('trainerRaces.form.chooseDate')}
        minimumDate={new Date()}
        error={error('date') ?? error('past')}
      />
      <DateField
        label={optional('time')}
        mode="time"
        value={form.time}
        onChange={(time) => set('time', time)}
        placeholder={t('trainerRaces.form.chooseTime')}
        onClear={{ label: t('trainerRaces.form.remove'), onPress: () => set('time', undefined) }}
      />
      <TextField
        label={optional('distance')}
        value={form.metres}
        onChangeText={(text) => set('metres', text.replace(/[^0-9]/g, ''))}
        keyboardType="number-pad"
        maxLength={4}
        {...extra(0)}
        error={error('metres')}
      />
      <TextField
        label={optional('raceClass')}
        value={form.raceClass}
        onChangeText={(text) => set('raceClass', text)}
        maxLength={RACE_LIMITS.raceClass}
        {...extra(1)}
        error={error('raceClass')}
      />
    </>
  );
}
