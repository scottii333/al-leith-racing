import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { fieldBoxClass, fieldBoxStyle } from '@/components/ui/field-box';
import { Icon } from '@/components/ui/icon';
import { multilineInputText, size, spacing } from '@/constants/theme';
import { useInputColors } from '@/hooks/use-input-colors';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

/** The longest description, as on Instagram. Our server checks the same limit. */
const DESCRIPTION_MAX = 2200;

/** The canvas height, less the box's thin edge above and below. */
const MIN_HEIGHT = size.thumbLarge + spacing.lg - 2 * spacing.hair;

export function DescriptionField({
  value,
  onChange,
}: {
  value: string;
  onChange: (text: string) => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const inputColors = useInputColors();
  const [focused, setFocused] = useState(false);
  // The canvas draws this tall box rounder than the one-line boxes.
  const box = { focused, radius: 'card' as const };
  return (
    <View className="gap-sm">
      <Text className="text-label text-muted">{t('newPost.description')}</Text>
      {/* Android drops a text input's own padding when its edge changes on focus, so the box is a view around it. */}
      <View className={fieldBoxClass(box)} style={fieldBoxStyle(box, theme)}>
        <TextInput
          testID="new-post-description"
          accessibilityLabel={t('newPost.description')}
          placeholder={t('newPost.placeholder')}
          {...inputColors}
          value={value}
          onChangeText={onChange}
          maxLength={DESCRIPTION_MAX}
          multiline
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          // Reaches the box's edges, so a tap anywhere in it opens the keyboard.
          className="-mx-md px-md py-compact text-body text-foreground"
          style={[multilineInputText, { minHeight: MIN_HEIGHT }]}
        />
      </View>
      <View className="flex-row items-center gap-xs">
        <Icon name="lock" size={12} color={theme.muted} />
        <Text className="text-caption text-muted">{t('newPost.membersOnly')}</Text>
      </View>
    </View>
  );
}
