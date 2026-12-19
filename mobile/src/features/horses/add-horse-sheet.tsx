import { Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { FormScroll } from '@/components/ui/form-scroll';
import { SaveProblemText } from '@/components/ui/save-problem-text';
import { SheetHeader } from '@/components/ui/sheet-header';
import { TextField } from '@/components/ui/text-field';
import { spacing } from '@/constants/theme';
import { useNextField } from '@/hooks/use-next-field';
import { useTranslation } from '@/i18n';
import { BRED_IN_CHOICES, type HorseProblem, NAME_MAX, SEX_CHOICES } from '@/lib/data/horse-input';

import type { HorseEditing } from './horse-editing';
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
 * Add a horse (trainers only): the name is required; the country bred, the year foaled and the
 * sex are optional (decision 0033). No photo until our server keeps photos (owner's choice, 2026-12-15).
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

/** The form: Cancel and Add on top, then the boxes. */
function SheetBody(props: ReturnType<typeof useHorseForm>) {
  const { form, set, problems, saveProblem, save, cancel, changed, editing } = props;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const field = useNextField(2);
  const nameProblem = problems.find(isNameProblem);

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
        <SaveProblemText problem={saveProblem} />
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
          label={t('addHorse.bredIn')}
          choices={BRED_IN_CHOICES}
          value={form.bredIn}
          wordOf={(code) => t(`horses.countries.${code}`)}
          onChange={(code) => set('bredIn', code)}
        />
        <TextField
          label={`${t('addHorse.foaled')} ${t('addHorse.optional')}`}
          value={form.foaled}
          onChangeText={(text) => set('foaled', text.replace(/[^0-9]/g, ''))}
          keyboardType="number-pad"
          maxLength={4}
          {...field(1)}
          error={problems.includes('foaled') ? t('addHorse.errors.foaled') : undefined}
        />
        <Choices
          label={t('addHorse.sex')}
          choices={SEX_CHOICES}
          value={form.sex}
          wordOf={(sex) => t(`horses.sexes.${sex}`)}
          onChange={(sex) => set('sex', sex)}
        />
      </FormScroll>
    </View>
  );
}

type ChoicesProps<T extends string> = {
  label: string;
  choices: readonly T[];
  value?: T;
  wordOf: (choice: T) => string;
  onChange: (choice: T | undefined) => void;
};

/** One choice from a few, as round chips. Optional: tapping the chosen one again clears it. */
function Choices<T extends string>({ label, choices, value, wordOf, onChange }: ChoicesProps<T>) {
  const { t } = useTranslation();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} className="gap-sm">
      <Text className="text-label text-foreground">
        {label} <Text className="text-muted">{t('addHorse.optional')}</Text>
      </Text>
      <View className="flex-row flex-wrap gap-sm">
        {choices.map((choice) => {
          const on = choice === value;
          return (
            <Pressable
              key={choice}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => onChange(on ? undefined : choice)}
              className={`min-h-touch justify-center rounded-full px-md active:opacity-70 ${on ? 'bg-foreground' : 'border border-hairline bg-surface'}`}
            >
              <Text className={`text-label ${on ? 'text-background' : 'text-foreground'}`}>
                {wordOf(choice)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
