import { Picker } from '@expo/ui/community/picker';
import { I18nManager, Keyboard, Modal, Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type WheelAnchor, wheelPlacement } from '@/components/ui/wheel-placement';
import { size, spacing } from '@/constants/theme';

type YearWheelProps = {
  /** Where the year box is on the screen, so the wheel opens right under it. */
  anchor: WheelAnchor;
  years: readonly number[];
  value: number;
  onChange: (year: number) => void;
  onClose: () => void;
};

/**
 * The iPhone year wheel in a small floating card under the year box, as on the canvas. Nothing is
 * dimmed over the box and the card never covers it (`wheelPlacement`); a tap elsewhere closes it.
 */
export function YearWheel({ anchor, years, value, onChange, onClose }: YearWheelProps) {
  const screen = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const place = wheelPlacement({
    anchor,
    screen,
    topInset: insets.top,
    bottomInset: Math.max(insets.bottom, Keyboard.metrics()?.height ?? 0),
    cardHeight: size.yearWheel,
    gap: spacing.sm,
    rightToLeft: I18nManager.isRTL,
  });

  return (
    <Modal transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <Pressable accessible={false} className="flex-1" onPress={onClose} />
      <View
        className="absolute justify-center overflow-hidden rounded-xl bg-surface"
        style={{
          start: place.start,
          top: place.top,
          width: anchor.width,
          height: place.height,
          borderCurve: 'continuous',
          boxShadow: '0 10px 40px rgba(0, 0, 0, 0.18)',
        }}
      >
        <Picker
          selectedValue={String(value)}
          onValueChange={(year) => onChange(Number(year))}
          testID="year-wheel"
        >
          {years.map((year) => (
            <Picker.Item key={year} label={String(year)} value={String(year)} />
          ))}
        </Picker>
      </View>
    </Modal>
  );
}
