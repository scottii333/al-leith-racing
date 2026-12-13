import { Image } from 'expo-image';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ErrorText } from '@/components/ui/error-text';
import { SheetHeader } from '@/components/ui/sheet-header';
import { TextField } from '@/components/ui/text-field';
import { size, spacing } from '@/constants/theme';
import { useNextField } from '@/hooks/use-next-field';
import { useTranslation } from '@/i18n';
import { BRED_IN_CHOICES, NAME_MAX, SEX_CHOICES } from '@/lib/data/horse-input';
import type { TeamKey } from '@/lib/data/team';

import { useHorseForm } from './use-horse-form';

type AddHorseSheetProps = { visible: boolean; trainer: TeamKey; onClose: () => void };

/**
 * Add a horse (trainers only): the name is required; a photo, the country bred, the year foaled
 * and the sex are optional. Approved in the 2026-11-09 preview (decision 0033).
 */
export function AddHorseSheet({ visible, trainer, onClose }: AddHorseSheetProps) {
  const horseForm = useHorseForm(trainer, onClose);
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

/** The form: Cancel and Add on top, then the photo and the boxes. */
function SheetBody(props: ReturnType<typeof useHorseForm>) {
  const { form, set, problems, photoProblem, choosePhoto, save, cancel } = props;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const field = useNextField(2);
  const nameProblem = problems.find((problem) => problem === 'name' || problem === 'duplicate');

  return (
    <KeyboardAvoidingView className="flex-1 bg-background" behavior="padding">
      <SheetHeader
        title={t('addHorse.title')}
        cancel={t('addHorse.cancel')}
        onCancel={cancel}
        action={t('addHorse.save')}
        onAction={save}
        actionTestID="add-horse-save"
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerClassName="gap-md self-center px-md pt-sm tablet:max-w-form"
        contentContainerStyle={{ width: '100%', paddingBottom: insets.bottom + spacing.xl }}
      >
        <PhotoBox uri={photoUri(form.photo)} onPress={choosePhoto} />
        <ErrorText text={photoProblem ? t(`addHorse.errors.${photoProblem}`) : undefined} />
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
        <Text className="text-caption text-muted">{t('addHorse.onThisPhone')}</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function photoUri(photo: unknown): string | undefined {
  return photo && typeof photo === 'object' && 'uri' in photo && typeof photo.uri === 'string'
    ? photo.uri
    : undefined;
}

/** The optional photo: a dashed box until one is chosen, then the photo itself (tap to change). */
function PhotoBox({ uri, onPress }: { uri?: string; onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={uri ? t('addHorse.changePhoto') : t('addHorse.addPhoto')}
      onPress={onPress}
      className={`active:opacity-80 items-center justify-center overflow-hidden rounded-card ${uri ? '' : 'border border-dashed border-muted bg-tint'}`}
      style={{ height: size.thumbLarge * 2 }}
    >
      {uri ? (
        <Image
          source={{ uri }}
          alt=""
          contentFit="cover"
          style={{ width: '100%', height: '100%' }}
        />
      ) : (
        <Text className="text-label font-semibold text-primary">
          + {t('addHorse.addPhoto')} {t('addHorse.optional')}
        </Text>
      )}
    </Pressable>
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
