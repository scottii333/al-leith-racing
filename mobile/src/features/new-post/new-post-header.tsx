import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { spacing } from '@/constants/theme';
import { backOnce } from '@/hooks/use-back';
import { useSheetTop } from '@/hooks/use-sheet-top';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

type Props = {
  title: string;
  /** The pill's word: Post on New update, Save on Edit update. */
  action: string;
  submitId: string;
  ready: boolean;
  busy: boolean;
  onCancel: () => void;
  onSubmit: () => void;
};

/** The top of New update and Edit update: Cancel, the title, and the pill, which shows a spinner while it sends. */
export function NewPostHeader({ title, action, submitId, ready, busy, onCancel, onSubmit }: Props) {
  const { t } = useTranslation();
  const top = useSheetTop(spacing.sm);
  const theme = useTheme();
  return (
    <View className="flex-row items-center px-sm py-sm" style={top}>
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        onPress={backOnce(onCancel)}
        className={`min-h-touch min-w-touch justify-center px-sm active:opacity-70 ${busy ? 'opacity-40' : ''}`}
      >
        <Text className="text-label text-primary">{t('newPost.cancel')}</Text>
      </Pressable>
      <Text
        accessibilityRole="header"
        className="flex-1 text-center text-label font-semibold text-foreground"
      >
        {title}
      </Text>
      <Pressable
        testID={submitId}
        accessibilityRole="button"
        accessibilityLabel={action}
        accessibilityState={{ disabled: !ready || busy, busy }}
        disabled={!ready || busy}
        onPress={onSubmit}
        className={`min-h-touch justify-center rounded-full bg-primary px-md active:opacity-70 ${ready ? 'opacity-100' : 'opacity-40'}`}
      >
        {busy ? (
          <ActivityIndicator color={theme['on-primary']} />
        ) : (
          <Text className="text-label font-semibold text-on-primary">{action}</Text>
        )}
      </Pressable>
    </View>
  );
}
