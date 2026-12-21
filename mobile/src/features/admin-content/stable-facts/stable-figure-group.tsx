import { View } from 'react-native';

import { Eyebrow } from '@/components/ui/eyebrow';
import { useTranslation } from '@/i18n';

import { type FigureKey, LABEL_OF, rowsOf, UNIT_OF, type StableForm } from './stable-form';
import { StableFigureTile } from './stable-figure-tile';

type StableFigureGroupProps = {
  title: string;
  keys: readonly FigureKey[];
  form: StableForm;
  /** Figures that differ from what our server holds. */
  changed: readonly FigureKey[];
  /** Figures that are empty or too big. */
  invalid: readonly FigureKey[];
  onType: (key: FigureKey) => (typed: string) => void;
};

/** A small title and its figures as tiles, two to a line (a wide one alone). */
export function StableFigureGroup({
  title,
  keys,
  form,
  changed,
  invalid,
  onType,
}: StableFigureGroupProps) {
  const { t } = useTranslation();
  return (
    <View className="gap-sm">
      <Eyebrow accessibilityRole="header" className="px-xs text-eyebrow text-muted">
        {title}
      </Eyebrow>
      {rowsOf(keys).map((row) => (
        <View key={row.keys.join()} className="flex-row gap-sm">
          {row.keys.map((key) => {
            const unit = UNIT_OF[key];
            return (
              <StableFigureTile
                key={key}
                testID={`stable-${key}`}
                label={t(LABEL_OF[key])}
                digits={form.digits[key]}
                onChangeText={onType(key)}
                invalid={invalid.includes(key)}
                changed={changed.includes(key)}
                unit={unit ? t(unit) : undefined}
              />
            );
          })}
          {row.spacer ? <View className="flex-1" /> : null}
        </View>
      ))}
    </View>
  );
}
