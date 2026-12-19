import { Picker } from '@expo/ui/community/picker';
import { Modal, Pressable, useWindowDimensions, View } from 'react-native';

import { size, spacing } from '@/constants/theme';

export type WheelAnchor = { x: number; y: number; width: number; height: number };

type YearWheelProps = {
  /** Where the year box is on the screen, so the wheel opens right under it. */
  anchor: WheelAnchor;
  years: readonly number[];
  value: number;
  onChange: (year: number) => void;
  onClose: () => void;
};

/**
 * The iPhone year wheel in a small floating card under the year box, as on the canvas. A tap
 * elsewhere closes it, and it opens above the box when there is no room below.
 */
export function YearWheel({ anchor, years, value, onChange, onClose }: YearWheelProps) {
  const { height } = useWindowDimensions();
  const below = anchor.y + anchor.height + spacing.xs;
  const fits = below + size.yearWheel <= height;
  const top = fits ? below : anchor.y - spacing.xs - size.yearWheel;

  return (
    <Modal transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <Pressable accessible={false} className="flex-1" onPress={onClose} />
      <View
        className="absolute justify-center overflow-hidden rounded-xl bg-surface"
        style={{
          left: anchor.x,
          top,
          width: anchor.width,
          height: size.yearWheel,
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
