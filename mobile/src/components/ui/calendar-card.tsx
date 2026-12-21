import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { ScrollView, useWindowDimensions } from 'react-native';

import { PopupCard } from '@/components/ui/popup-card';
import type { WheelAnchor } from '@/components/ui/wheel-placement';
import { size, spacing } from '@/constants/theme';
import { useScheme, useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

type CalendarCardProps = {
  anchor: WheelAnchor;
  value: Date;
  minimumDate?: Date;
  maximumDate?: Date;
  onChange: (value: Date) => void;
  onClose: () => void;
};

/**
 * The month calendar under the date box, as on the canvas, with the phone's own calendar inside
 * (SwiftUI, through `@expo/ui`). Choosing a day closes it; it never covers the box (rule R30).
 */
export function CalendarCard({ anchor, value, onChange, onClose, ...range }: CalendarCardProps) {
  const { language } = useTranslation();
  const theme = useTheme();
  const scheme = useScheme();
  const screen = useWindowDimensions();
  const width = Math.min(size.calendarWidth, screen.width - spacing.md * 2);
  return (
    <PopupCard fit anchor={anchor} width={width} height={size.calendarHeight} onClose={onClose}>
      <ScrollView>
        <DateTimePicker
          value={value}
          mode="date"
          display="inline"
          minimumDate={range.minimumDate}
          maximumDate={range.maximumDate}
          accentColor={theme.primary}
          themeVariant={scheme}
          locale={language === 'ar' ? 'ar' : 'en_GB'}
          onValueChange={(_, date) => {
            onChange(date);
            onClose();
          }}
        />
      </ScrollView>
    </PopupCard>
  );
}
