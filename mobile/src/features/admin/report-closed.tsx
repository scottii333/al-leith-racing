import { Text, View } from 'react-native';

import { Eyebrow } from '@/components/ui/eyebrow';
import { useTranslation } from '@/i18n';

/** The small capital title over what the admin decides, and over what was decided. */
export function DecisionTitle() {
  const { t } = useTranslation();
  return (
    <Eyebrow accessibilityRole="header" className="px-xs text-eyebrow text-muted">
      {t('adminReports.decision')}
    </Eyebrow>
  );
}

type ClosedProps = { label: string; closer: string };

/** What was decided, on a cream pill, and who closed it. No time: the admin record has it. */
export function ClosedDecision({ label, closer }: ClosedProps) {
  return (
    <View className="gap-sm">
      <DecisionTitle />
      <View className="flex-row flex-wrap items-center gap-md rounded-card border border-hairline bg-surface p-md">
        <View className="rounded-full bg-tint px-inset py-thin">
          <Text className="text-row-note font-semibold text-foreground">{label}</Text>
        </View>
        <Text className="text-row-note text-muted">{closer}</Text>
      </View>
    </View>
  );
}
