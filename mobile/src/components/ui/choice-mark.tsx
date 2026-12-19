import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/hooks/use-theme';

type ChoiceMarkProps = {
  state: 'on' | 'off';
  /** A square box for "pick any", a round button for "pick one". */
  shape: 'box' | 'round';
};

const MARK = 22;
const DOT = 10;
const TICK = 14;

/**
 * The tick box or round button drawn at the end of a choice row. Only a picture: the row around it
 * tells screen readers whether it is ticked.
 */
export function ChoiceMark({ state, shape }: ChoiceMarkProps) {
  const theme = useTheme();
  const on = state === 'on';
  if (shape === 'round') {
    return (
      <View
        accessible={false}
        className={`items-center justify-center rounded-full border-2 ${on ? 'border-primary' : 'border-border'}`}
        style={{ width: MARK, height: MARK }}
      >
        {on ? (
          <View className="rounded-full bg-primary" style={{ width: DOT, height: DOT }} />
        ) : null}
      </View>
    );
  }
  return (
    <View
      accessible={false}
      className={`items-center justify-center rounded-check border-2 ${on ? 'border-primary bg-primary' : 'border-border'}`}
      style={{ width: MARK, height: MARK }}
    >
      {on ? <Icon name="check" size={TICK} color={theme['on-primary']} /> : null}
    </View>
  );
}
