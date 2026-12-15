import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { useTranslation } from '@/i18n';

type LoadProblemProps = {
  /** What could not load, such as "Could not load races". */
  title: string;
  /** Asks our server again; the button spins until the answer comes. */
  onRetry: () => unknown;
};

/** Takes the place of a list that could not load and has no saved copy (decision 0064). */
export function LoadProblem({ title, onRetry }: LoadProblemProps) {
  const { t } = useTranslation();
  return (
    <View className="gap-sm rounded-card bg-tint p-md">
      <Text accessibilityRole="header" className="font-display text-section text-foreground">
        {title}
      </Text>
      <Text className="text-body text-muted">{t('loadProblem.note')}</Text>
      <Button title={t('loadProblem.retry')} onPress={onRetry} />
    </View>
  );
}
