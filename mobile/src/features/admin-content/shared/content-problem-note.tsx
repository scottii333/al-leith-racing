import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { ErrorText } from '@/components/ui/error-text';
import { useTranslation } from '@/i18n';
import type { ContentProblem } from '@/lib/api/admin-content-write';

import type { ContentKind } from './content-kind';
import { contentProblemWords } from './content-problem';

type ContentProblemNoteProps = {
  problem: ContentProblem | undefined;
  kind: ContentKind;
  /** Loads the item again, as it is now; the form then shows the newest words. */
  onReload: () => unknown;
};

/**
 * At the top of a form that was not saved: a red line saying why (read aloud), or, when someone else
 * changed the item first, the card with Reload. Nothing is shown when there is no problem.
 */
export function ContentProblemNote({ problem, kind, onReload }: ContentProblemNoteProps) {
  const { t } = useTranslation();
  if (!problem) return null;
  if (problem !== 'conflict') {
    return <ErrorText text={t(contentProblemWords(problem, kind))} />;
  }
  return (
    <View accessibilityRole="alert" className="gap-sm rounded-card bg-tint p-md">
      <Text accessibilityRole="header" className="font-display text-section text-foreground">
        {t('adminContent.conflict.title')}
      </Text>
      <Text className="text-body text-muted">{t('adminContent.conflict.note')}</Text>
      <Button title={t('adminContent.conflict.reload')} onPress={onReload} />
    </View>
  );
}
