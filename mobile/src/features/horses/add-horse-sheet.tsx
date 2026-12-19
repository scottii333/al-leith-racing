import { Modal, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { FormScroll } from '@/components/ui/form-scroll';
import { SaveProblemText } from '@/components/ui/save-problem-text';
import { SheetHeader } from '@/components/ui/sheet-header';
import { TextField } from '@/components/ui/text-field';
import { spacing } from '@/constants/theme';
import { useNextField } from '@/hooks/use-next-field';
import { useTranslation } from '@/i18n';
import {
  BRED_IN_CHOICES,
  COLOUR_MAX,
  type HorseProblem,
  NAME_MAX,
  PARENT_MAX,
  SEX_CHOICES,
} from '@/lib/data/horse-input';

import { BreedField } from './breed-field';
import { Choices } from './horse-choices';
import type { HorseEditing } from './horse-editing';
import { HorsePhotoRow } from './horse-photo-row';
import { useHorseForm } from './use-horse-form';

type AddHorseSheetProps = {
  visible: boolean;
  /** The trainer's horses so far, so a name they already have is caught before asking our server. */
  horses: readonly { key: string }[];
  onClose: () => void;
  /** The horse to edit, filled in; leave out for Add a horse. */
  editing?: HorseEditing;
};

/**
 * Add a horse (trainers only): the name is required; the sex, breed, colour, year foaled, country
 * bred, sire and dam are optional (decision 0033, rule R9). The photo spot on top is optional too (rule R29).
 */
export function AddHorseSheet({ visible, horses, onClose, editing }: AddHorseSheetProps) {
  const horseForm = useHorseForm(horses, onClose, editing);
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={horseForm.cancel}
    >
      {/* Its own safe area, so the bottom gap is the home bar only, not the tab bar the sheet covers. */}
      <SafeAreaProvider>
        <SheetBody {...horseForm} />
      </SafeAreaProvider>
    </Modal>
  );
}

/**
 * The form without a sheet around it, so Add race can show it in its own sheet (a second sheet on
 * top does not open reliably).
 */
export function AddHorseForm({ horses, onClose }: Pick<AddHorseSheetProps, 'horses' | 'onClose'>) {
  return <SheetBody {...useHorseForm(horses, onClose)} />;
}

const NAME_PROBLEMS = ['name', 'duplicate', 'wins'] as const;
const isNameProblem = (problem: HorseProblem): problem is (typeof NAME_PROBLEMS)[number] =>
  (NAME_PROBLEMS as readonly string[]).includes(problem);

/** The form: Cancel and Add on top, then the boxes in the order of the design. */
function SheetBody(props: ReturnType<typeof useHorseForm>) {
  const { save, cancel, changed, editing } = props;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-background">
      <SheetHeader
        title={t(editing ? 'horseActions.edit' : 'addHorse.title')}
        cancel={t('addHorse.cancel')}
        onCancel={cancel}
        action={t(editing ? 'admin.save' : 'addHorse.save')}
        onAction={save}
        actionTestID="add-horse-save"
        actionOff={editing && !changed}
      />
      <FormScroll
        contentContainerClassName="gap-md self-center px-md pt-sm tablet:max-w-form"
        contentContainerStyle={{ width: '100%', paddingBottom: insets.bottom + spacing.xl }}
      >
        <Boxes {...props} />
      </FormScroll>
    </View>
  );
}

/** The boxes in the order of the design: name, sex, breed, colour, year, country, sire and dam. */
function Boxes({
  form,
  set,
  problems,
  saveProblem,
  photo,
  setPhoto,
  photoUrl,
}: ReturnType<typeof useHorseForm>) {
  const { t } = useTranslation();
  const field = useNextField(5);
  const nameProblem = problems.find(isNameProblem);

  return (
    <>
      <SaveProblemText problem={saveProblem} />
      <HorsePhotoRow kept={photoUrl} choice={photo} onChoice={setPhoto} />
      <TextField
        label={t('addHorse.name')}
        value={form.name}
        onChangeText={(text) => set('name', text)}
        maxLength={NAME_MAX}
        autoCapitalize="words"
        autoCorrect={false}
        {...field(0)}
        error={nameProblem ? t(`addHorse.errors.${nameProblem}`) : undefined}
      />
      <Choices
        label={t('addHorse.sex')}
        choices={SEX_CHOICES}
        value={form.sex}
        wordOf={(sex) => t(`horses.sexes.${sex}`)}
        onChange={(sex) => set('sex', sex)}
      />
      <BreedField value={form.breed} onChange={(breed) => set('breed', breed)} />
      <OptionalText
        name="colour"
        value={form.colour}
        max={COLOUR_MAX}
        set={set}
        tooLong={problems.includes('colour')}
        capitals="sentences"
        {...field(1)}
      />
      <TextField
        label={`${t('addHorse.foaled')} ${t('addHorse.optional')}`}
        value={form.foaled}
        onChangeText={(text) => set('foaled', text.replace(/[^0-9]/g, ''))}
        keyboardType="number-pad"
        maxLength={4}
        {...field(2)}
        error={problems.includes('foaled') ? t('addHorse.errors.foaled') : undefined}
      />
      <Choices
        label={t('addHorse.bredIn')}
        choices={BRED_IN_CHOICES}
        value={form.bredIn}
        wordOf={(code) => t(`horses.countries.${code}`)}
        onChange={(code) => set('bredIn', code)}
      />
      <OptionalText
        name="sire"
        value={form.sire}
        max={PARENT_MAX}
        set={set}
        tooLong={problems.includes('sire')}
        capitals="words"
        {...field(3)}
      />
      <OptionalText
        name="dam"
        value={form.dam}
        max={PARENT_MAX}
        set={set}
        tooLong={problems.includes('dam')}
        capitals="words"
        {...field(4)}
      />
    </>
  );
}

type OptionalTextProps = {
  name: 'colour' | 'sire' | 'dam';
  value: string | undefined;
  max: number;
  set: (name: 'colour' | 'sire' | 'dam', value: string) => void;
  tooLong: boolean;
  capitals: 'sentences' | 'words';
} & ReturnType<ReturnType<typeof useNextField>>;

/** A free-text box that may stay empty: colour, sire or dam. */
function OptionalText({ name, value, max, set, tooLong, capitals, ...next }: OptionalTextProps) {
  const { t } = useTranslation();
  return (
    <TextField
      label={`${t(`addHorse.${name}`)} ${t('addHorse.optional')}`}
      value={value ?? ''}
      onChangeText={(text) => set(name, text)}
      maxLength={max}
      autoCapitalize={capitals}
      {...next}
      error={tooLong ? t('addHorse.errors.tooLong', { max: String(max) }) : undefined}
    />
  );
}
