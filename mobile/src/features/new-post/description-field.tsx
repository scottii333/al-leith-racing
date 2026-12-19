import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { fieldBoxClass, fieldBoxStyle } from '@/components/ui/field-box';
import { Icon } from '@/components/ui/icon';
import { multilineInputText, radius, size, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

/** The longest description, as on Instagram. Our server checks the same limit. */
export const DESCRIPTION_MAX = 2200;

export function DescriptionField({
  value,
  onChange,
}: {
  value: string;
  onChange: (text: string) => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const box = { focused };
  return (
    <View className="gap-sm">
      <Text className="text-label text-muted">{t('newPost.description')}</Text>
      <TextInput
        testID="new-post-description"
        accessibilityLabel={t('newPost.description')}
        placeholder={t('newPost.placeholder')}
        placeholderTextColor={theme.muted}
        value={value}
        onChangeText={onChange}
        maxLength={DESCRIPTION_MAX}
        multiline
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className={`py-compact text-body text-foreground ${fieldBoxClass(box)}`}
        style={[
          multilineInputText,
          fieldBoxStyle(box, theme),
          // The canvas draws this tall box rounder than the one-line boxes.
          { minHeight: size.thumbLarge + spacing.lg, borderRadius: radius.card },
        ]}
      />
      <View className="flex-row items-center gap-xs">
        <Icon name="lock" size={12} color={theme.muted} />
        <Text className="text-caption text-muted">{t('newPost.membersOnly')}</Text>
      </View>
    </View>
  );
}
