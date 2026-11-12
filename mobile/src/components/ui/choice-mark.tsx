import { SymbolView } from 'expo-symbols';
import { View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

type ChoiceMarkProps = {
  /** "mixed" shows a dash, for "All" when only some are ticked. */
  state: 'on' | 'off' | 'mixed';
  /** A square box for "pick any", a round button for "pick one". */
  shape: 'box' | 'round';
};

const MARK = 22;
const DOT = 10;

/**
 * The tick box or round button drawn at the end of a choice row. Only a picture: the row around it
 * tells screen readers whether it is ticked.
 */
export function ChoiceMark({ state, shape }: ChoiceMarkProps) {
  const theme = useTheme();
  const on = state !== 'off';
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
      className={`items-center justify-center rounded-sm border-2 ${on ? 'border-primary bg-primary' : 'border-border'}`}
      style={{ width: MARK, height: MARK }}
    >
      {on ? (
        <SymbolView
          name={
            state === 'mixed'
              ? { ios: 'minus', android: 'remove' }
              : { ios: 'checkmark', android: 'check' }
          }
          size={13}
          weight="bold"
          tintColor={theme['on-primary']}
        />
      ) : null}
    </View>
  );
}
