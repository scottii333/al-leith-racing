import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import { ErrorText } from '@/components/ui/error-text';
import { fieldBoxClass, fieldBoxStyle } from '@/components/ui/field-box';
import { useScheme, useTheme } from '@/hooks/use-theme';
import { useTranslation, type Language } from '@/i18n';

type DateFieldProps = {
  label: string;
  mode: 'date' | 'time';
  /** The chosen value, or nothing yet. */
  value?: Date;
  onChange: (value: Date) => void;
  /** Shown while nothing is chosen ("Choose the race day"). */
  placeholder: string;
  minimumDate?: Date;
  error?: string;
  /** A small "Remove" button for optional fields. */
  onClear?: { label: string; onPress: () => void };
};

/**
 * A date or a time, with the phone's own picker (SwiftUI on iPhone, Material on Android), through
 * `@expo/ui`, already in the app (decision 0032). Until a value is chosen the row shows words; the
 * first tap fills in today (iPhone, which then shows its small picker) or opens Android's dialog.
 */
export function DateField(props: DateFieldProps) {
  const { label, value, error, onClear } = props;
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const box = { error: Boolean(error) };

  return (
    <View className="gap-xs">
      <Text className="text-label text-foreground">{label}</Text>
      <View
        className={`flex-row items-center gap-sm ${fieldBoxClass(box)}`}
        style={fieldBoxStyle(box, theme)}
      >
        {Platform.OS === 'ios' && value ? (
          <IosPicker {...props} value={value} />
        ) : (
          <TapRow {...props} onOpen={() => setOpen(true)} />
        )}
        {onClear && value ? (
          <Pressable
            accessibilityRole="button"
            onPress={onClear.onPress}
            className="min-h-touch justify-center ps-sm active:opacity-70"
          >
            <Text className="text-label text-primary">{onClear.label}</Text>
          </Pressable>
        ) : null}
      </View>
      {open ? <AndroidDialog {...props} onClose={() => setOpen(false)} /> : null}
      <ErrorText text={error} />
    </View>
  );
}

/** iPhone: the phone's small picker inside the row. */
function IosPicker({ mode, value, minimumDate, onChange }: DateFieldProps & { value: Date }) {
  const { language } = useTranslation();
  const theme = useTheme();
  const scheme = useScheme();
  return (
    <View className="flex-1 items-start">
      <DateTimePicker
        value={value}
        mode={mode}
        display="compact"
        minimumDate={minimumDate}
        accentColor={theme.primary}
        themeVariant={scheme}
        locale={language === 'ar' ? 'ar' : 'en_GB'}
        onValueChange={(_, date) => onChange(date)}
      />
    </View>
  );
}

/** Words in the row until a value is chosen (and always on Android, where a dialog opens). */
function TapRow({
  label,
  mode,
  value,
  placeholder,
  minimumDate,
  error,
  onChange,
  onOpen,
}: DateFieldProps & { onOpen: () => void }) {
  const { language } = useTranslation();
  const shown = value ? formatValue(value, mode, language) : placeholder;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${shown}`}
      accessibilityHint={error}
      onPress={() => (Platform.OS === 'ios' ? onChange(startValue(minimumDate)) : onOpen())}
      className="min-h-control flex-1 justify-center active:opacity-70"
    >
      <Text className={`text-body ${value ? 'text-foreground' : 'text-muted'}`}>{shown}</Text>
    </Pressable>
  );
}

/** Android: the phone's own date or time dialog. It closes itself when a value is chosen. */
function AndroidDialog({
  mode,
  value,
  minimumDate,
  onChange,
  onClose,
}: DateFieldProps & { onClose: () => void }) {
  const theme = useTheme();
  if (Platform.OS !== 'android') return null;
  return (
    <DateTimePicker
      value={value ?? startValue(minimumDate)}
      mode={mode}
      minimumDate={minimumDate}
      is24Hour
      accentColor={theme.primary}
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

function formatValue(value: Date, mode: 'date' | 'time', language: Language): string {
  const locale = language === 'ar' ? 'ar' : 'en-GB';
  const options: Intl.DateTimeFormatOptions =
    mode === 'date'
      ? { day: 'numeric', month: 'long', year: 'numeric' }
      : { hour: '2-digit', minute: '2-digit', hour12: false };
  return new Intl.DateTimeFormat(locale, options).format(value);
}

/** "2026-11-22" from a picked date, on the phone's own calendar day. */
export function toIsoDate(value: Date): string {
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${value.getFullYear()}-${month}-${day}`;
}

/** "14:30" from a picked time. */
export function toTime(value: Date): string {
  const hours = String(value.getHours()).padStart(2, '0');
  const minutes = String(value.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}
