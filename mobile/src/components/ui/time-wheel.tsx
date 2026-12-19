import { View } from 'react-native';

import { PopupCard } from '@/components/ui/popup-card';
import type { WheelAnchor } from '@/components/ui/wheel-placement';
import { WheelBand, WheelColumn } from '@/components/ui/wheel-column';
import { twoDigits, withTime } from '@/components/ui/wheel-math';
import { size } from '@/constants/theme';
import { useTranslation } from '@/i18n';

const HOURS = Array.from({ length: 24 }, (_, hour) => twoDigits(hour));
const MINUTES = Array.from({ length: 60 }, (_, minute) => twoDigits(minute));

type TimeWheelProps = {
  anchor: WheelAnchor;
  value: Date;
  onChange: (value: Date) => void;
  onClose: () => void;
};

/** The time card under the time box: an hour wheel and a minute wheel, as on the canvas. */
export function TimeWheel({ anchor, value, onChange, onClose }: TimeWheelProps) {
  const { t } = useTranslation();
  const hours = value.getHours();
  const minutes = value.getMinutes();
  return (
    <PopupCard
      anchor={anchor}
      width={size.timeWheelWidth}
      height={size.yearWheel}
      onClose={onClose}
    >
      <WheelBand />
      <View className="flex-1 flex-row px-md">
        <WheelColumn
          testID="hour-wheel"
          label={t('common.hour')}
          values={HOURS}
          index={hours}
          onSettle={(row) => onChange(withTime(value, row, minutes))}
        />
        <WheelColumn
          testID="minute-wheel"
          label={t('common.minute')}
          values={MINUTES}
          index={minutes}
          onSettle={(row) => onChange(withTime(value, hours, row))}
        />
      </View>
    </PopupCard>
  );
}
