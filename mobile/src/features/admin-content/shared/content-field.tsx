import type { TextInputProps } from 'react-native';
import { Text, View } from 'react-native';

import { TextField } from '@/components/ui/text-field';
import { useTranslation } from '@/i18n';

import { countLetters, DIRECTION_OF, type FieldLanguage } from './field-text';

export type ContentFieldProps = Pick<
  TextInputProps,
  'value' | 'onChangeText' | 'placeholder' | 'multiline' | 'autoCapitalize' | 'autoCorrect'
> & {
  /** What the box holds, such as "Name"; the language is added to it. */
  label: string;
  language: FieldLanguage;
  /** False for a box that has no twin in the other language, so its label is just the name. */
  showLanguage?: boolean;
  /** Said after the label in a lighter colour, such as "Optional". */
  note?: string;
  /** The most letters the box takes; it shows "88 / 240" under the box and stops typing there. */
  limit?: number;
  /** The problem with this box, already translated. */
  error?: string;
};

/**
 * One box of a content form, held to one language: "Name · English" types left to right and "Name ·
 * Arabic" right to left, in either app language, as the canvas draws them (decision 0092).
 */
export function ContentField({
  label,
  language,
  showLanguage = true,
  limit,
  value = '',
  ...rest
}: ContentFieldProps) {
  const { t } = useTranslation();
  const named = showLanguage
    ? t('adminContent.fieldLabel', { label, language: t(`adminContent.languages.${language}`) })
    : label;
  return (
    <View className="gap-xs">
      <TextField
        {...rest}
        label={named}
        value={value}
        direction={DIRECTION_OF[language]}
        maxLength={limit}
        accessibilityLanguage={language}
        autoComplete="off"
      />
      {limit ? (
        <View className="items-end px-xs">
          <Text className="text-caption text-muted">
            {t('adminContent.counter', { count: String(countLetters(value)), max: String(limit) })}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
