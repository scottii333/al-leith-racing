import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import { CalendarCard } from '@/components/ui/calendar-card';
import { dateText } from '@/components/ui/date-text';
import { ErrorText } from '@/components/ui/error-text';
import { fieldBoxClass, fieldBoxStyle } from '@/components/ui/field-box';
import { Icon } from '@/components/ui/icon';
import { TimeWheel } from '@/components/ui/time-wheel';
import { usePopupAnchor } from '@/components/ui/use-popup-anchor';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

type DateFieldProps = {
  label: string;
  mode: 'date' | 'time';
  /** The chosen value, or nothing yet. */
  value?: Date;
  onChange: (value: Date) => void;
  /** Shown while nothing is chosen ("Choose a day"). */
  placeholder: string;
  minimumDate?: Date;
  /** The last day that may be chosen, such as today for a win that has happened. */
  maximumDate?: Date;
  error?: string;
  /** A small red x for optional fields; the words are only read aloud. */
  onClear?: { label: string; onPress: () => void };
};

/**
 * A date or a time. On iPhone a tap opens our own card under the box (a calendar, or hour and
 * minute wheels), never over it (rule R30); Android opens the phone's own dialog.
 */
export function DateField(props: DateFieldProps) {
  const { label, mode, value, error, onClear, onChange, minimumDate, maximumDate } = props;
  const theme = useTheme();
  const { boxRef, anchor, open, close } = usePopupAnchor();
  const [dialog, setDialog] = useState(false);
  const box = { error: Boolean(error), focused: anchor !== undefined };

  const tap = () => {
    if (Platform.OS === 'android') return setDialog(true);
    if (!value) onChange(startValue(minimumDate));
    open();
  };

  return (
    <View className="gap-xs">
      <Text className="text-label text-foreground">{label}</Text>
      <View
        ref={boxRef}
        collapsable={false}
        className={`flex-row items-center gap-sm ${fieldBoxClass(box)}`}
        style={fieldBoxStyle(box, theme)}
      >
        <TapRow {...props} onOpen={tap} />
        {onClear && value ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={onClear.label}
            onPress={() => {
              close();
              onClear.onPress();
            }}
            className="min-h-touch min-w-touch items-center justify-center active:opacity-70"
          >
            <Icon name="close" size={18} color={theme.error} />
          </Pressable>
        ) : null}
      </View>
      {anchor && value && mode === 'date' ? (
        <CalendarCard
          anchor={anchor}
          value={value}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onChange={onChange}
          onClose={close}
        />
      ) : null}
      {anchor && value && mode === 'time' ? (
        <TimeWheel anchor={anchor} value={value} onChange={onChange} onClose={close} />
      ) : null}
      {dialog ? <AndroidDialog {...props} onClose={() => setDialog(false)} /> : null}
      <ErrorText text={error} />
    </View>
  );
}

/** Words in the row until a value is chosen, then the value in a grey pill. */
function TapRow({
  label,
  mode,
  value,
  placeholder,
  error,
  onOpen,
}: DateFieldProps & { onOpen: () => void }) {
  const { language } = useTranslation();
  const shown = value ? dateText(value, mode, language) : placeholder;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${shown}`}
      accessibilityHint={error}
      onPress={onOpen}
      className="min-h-control flex-1 justify-center active:opacity-70"
    >
      {value ? (
        <View className="self-start rounded-full bg-hairline px-md py-xs">
          <Text className="text-body text-foreground">{shown}</Text>
        </View>
      ) : (
        <Text className="text-body text-muted">{shown}</Text>
      )}
    </Pressable>
  );
}

/** Android: the phone's own date or time dialog. It closes itself when a value is chosen. */
function AndroidDialog({
  mode,
  value,
  minimumDate,
  maximumDate,
  onChange,
  onClose,
}: DateFieldProps & { onClose: () => void }) {
  const theme = useTheme();
  const { t } = useTranslation();
  if (Platform.OS !== 'android') return null;
  return (
    <DateTimePicker
      value={value ?? startValue(minimumDate)}
      mode={mode}
      minimumDate={minimumDate}
      maximumDate={maximumDate}
      is24Hour
      accentColor={theme.primary}
      positiveButton={{ label: t('common.ok') }}
      negativeButton={{ label: t('common.cancel') }}
      onValueChange={(_, date) => {
        onClose();
        onChange(date);
      }}
      onDismiss={onClose}
    />
  );
}

function startValue(minimumDate?: Date): Date {
  const now = new Date();
  return minimumDate && minimumDate > now ? minimumDate : now;
}
