import { I18nManager, Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { size } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import type { RecordEntry } from '@/lib/api/admin-record-read';
import { formatTimeOfDay } from '@/lib/format-date';

import {
  plainSentence,
  recordArea,
  recordEmail,
  recordIcon,
  recordReported,
  recordReview,
  recordSentence,
  sentenceParts,
} from './record-list';

// An email is always written left to right, but it starts at the row's own start edge.
const emailStyle = {
  writingDirection: 'ltr',
  textAlign: I18nManager.isRTL ? 'right' : 'left',
} as const;

/**
 * One line of the admin record: what was done, to whom, with the person's full email (or what a
 * closed report was about) under it and the time on the other side. Read only, so it is not a button.
 */
export function RecordRow({ entry }: { entry: RecordEntry }) {
  const { t, language } = useTranslation();
  const theme = useTheme();
  const sentence = recordSentence(entry, t);
  const email = recordEmail(entry);
  const note = recordReported(entry, t) ?? recordArea(entry, t) ?? recordReview(entry, t);
  const time = formatTimeOfDay(entry.createdAt, language);
  return (
    <View
      accessible
      accessibilityLabel={[plainSentence(sentence), email, note, time].filter(Boolean).join(', ')}
      className="min-h-touch flex-row items-start gap-compact px-md py-compact"
    >
      <View
        className="items-center justify-center rounded-md bg-tint"
        style={{ width: size.touch, height: size.touch }}
      >
        <Icon name={recordIcon(entry)} size={20} color={theme.foreground} />
      </View>
      <View className="flex-1 gap-hair">
        <Text className="text-body text-foreground">
          {sentenceParts(sentence).map((part, at) => (
            <Text key={at} className={part.strong ? 'font-semibold' : undefined}>
              {part.text}
            </Text>
          ))}
        </Text>
        {email ? (
          <Text className="text-caption text-muted" style={emailStyle}>
            {email}
          </Text>
        ) : null}
        {note ? <Text className="text-caption text-muted">{note}</Text> : null}
      </View>
      <Text className="text-caption text-muted">{time}</Text>
    </View>
  );
}
