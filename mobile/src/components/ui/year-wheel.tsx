import { PopupCard } from '@/components/ui/popup-card';
import type { WheelAnchor } from '@/components/ui/wheel-placement';
import { WheelBand, WheelColumn } from '@/components/ui/wheel-column';
import { size } from '@/constants/theme';

type YearWheelProps = {
  /** Where the year box is on the screen, so the wheel opens right under it. */
  anchor: WheelAnchor;
  label: string;
  years: readonly number[];
  value: number;
  onChange: (year: number) => void;
  onClose: () => void;
};

/**
 * The year wheel in a small floating card under the year box, as on the canvas. It is our own
 * wheel, as wide as the box, so no year is ever cut off; a tap elsewhere closes it.
 */
export function YearWheel({ anchor, label, years, value, onChange, onClose }: YearWheelProps) {
  return (
    <PopupCard anchor={anchor} width={anchor.width} height={size.yearWheel} onClose={onClose}>
      <WheelBand />
      <WheelColumn
        testID="year-wheel"
        label={label}
        values={years.map(String)}
        index={Math.max(0, years.indexOf(value))}
        onSettle={(row) => onChange(years[row] ?? value)}
      />
    </PopupCard>
  );
}
