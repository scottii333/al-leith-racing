import { Pair } from '@/components/ui/pair';
import { SaveProblemText } from '@/components/ui/save-problem-text';
import { TextField } from '@/components/ui/text-field';
import { useNextField } from '@/hooks/use-next-field';
import { useTranslation } from '@/i18n';
import { COLOUR_MAX, type HorseProblem, NAME_MAX, PARENT_MAX } from '@/lib/data/horse-input';
import { todayIso } from '@/lib/data/race-days';

import { BreedField } from './breed-field';
import { HorsePhotoRow } from './horse-photo-row';
import { BredInField, FoaledField, SexField } from './horse-selects';
import type { useHorseForm } from './use-horse-form';

const NAME_PROBLEMS = ['name', 'duplicate', 'wins'] as const;
const isNameProblem = (problem: HorseProblem): problem is (typeof NAME_PROBLEMS)[number] =>
  (NAME_PROBLEMS as readonly string[]).includes(problem);

/**
 * The boxes in the order of the canvas: photo, name, year and sex, breed, colour, sire and dam,
 * country. The colour stays after the breed because the owner kept it (it is not on the canvas).
 */
export function HorseBoxes({
  form,
  set,
  problems,
  saveProblem,
  photo,
  setPhoto,
  photoUrl,
}: ReturnType<typeof useHorseForm>) {
  const { t } = useTranslation();
  const field = useNextField(4);
  const nameProblem = problems.find(isNameProblem);
  // The UAE's year, the one our server checks the year foaled against.
  const thisYear = Number(todayIso().slice(0, 4));
  const text = { set, problems };

  return (
    <>
      <SaveProblemText problem={saveProblem} />
      <HorsePhotoRow kept={photoUrl} choice={photo} onChoice={setPhoto} />
      <TextField
        label={t('addHorse.name')}
        value={form.name}
        onChangeText={(value) => set('name', value)}
        maxLength={NAME_MAX}
        autoCapitalize="words"
        autoCorrect={false}
        {...field(0)}
        error={nameProblem ? t(`addHorse.errors.${nameProblem}`) : undefined}
      />
      <Pair>
        <FoaledField
          value={form.foaled}
          onChange={(foaled) => set('foaled', foaled)}
          thisYear={thisYear}
          error={problems.includes('foaled') ? t('addHorse.errors.foaled') : undefined}
        />
        <SexField value={form.sex} onChange={(sex) => set('sex', sex)} />
      </Pair>
      <BreedField value={form.breed} onChange={(breed) => set('breed', breed)} />
      <OptionalText
        name="colour"
        value={form.colour}
        max={COLOUR_MAX}
        capitals="sentences"
        {...text}
        {...field(1)}
      />
      <Pair>
        <OptionalText
          name="sire"
          value={form.sire}
          max={PARENT_MAX}
          capitals="words"
          {...text}
          {...field(2)}
        />
        <OptionalText
          name="dam"
          value={form.dam}
          max={PARENT_MAX}
          capitals="words"
          {...text}
          {...field(3)}
        />
      </Pair>
      <BredInField value={form.bredIn} onChange={(code) => set('bredIn', code)} />
    </>
  );
}

type OptionalTextProps = {
  name: 'colour' | 'sire' | 'dam';
  value: string | undefined;
  max: number;
  set: (name: 'colour' | 'sire' | 'dam', value: string) => void;
  problems: readonly HorseProblem[];
  capitals: 'sentences' | 'words';
} & ReturnType<ReturnType<typeof useNextField>>;

/** A free-text box that may stay empty: colour, sire or dam. */
function OptionalText({ name, value, max, set, problems, capitals, ...next }: OptionalTextProps) {
  const { t } = useTranslation();
  return (
    <TextField
      testID={`add-horse-${name}`}
      label={t(`addHorse.${name}`)}
      note={t('addHorse.optional')}
      value={value ?? ''}
      onChangeText={(text) => set(name, text)}
      maxLength={max}
      autoCapitalize={capitals}
      {...next}
      error={
        problems.includes(name) ? t('addHorse.errors.tooLong', { max: String(max) }) : undefined
      }
    />
  );
}
