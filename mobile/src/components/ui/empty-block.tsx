import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon, type IconName } from '@/components/ui/icon';
import { size } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const ICON = 40;

type EmptyBlockProps = {
  /** The screen's own sign, such as `horse` or `flag`. */
  icon: IconName;
  /** One short line, already translated. */
  text: string;
  /** The one tap that fixes it ("Add horse"); left out when there is nothing to do. */
  action?: { label: string; onPress: () => void; testID?: string };
  /** The sign in the muted blue instead of navy, for "nothing matches your search". */
  muted?: boolean;
  testID?: string;
};

/**
 * What every empty list and sheet shows, as on the canvas: a cream circle with the screen's sign,
 * one muted line and, when a tap fixes it, the navy button. It grows to the free space and centres itself there.
 */
export function EmptyBlock({ icon, text, action, muted, testID }: EmptyBlockProps) {
  const theme = useTheme();
  return (
    <View testID={testID} className="grow items-center justify-center px-lg py-lg">
      <View
        className="items-center justify-center rounded-full bg-tint"
        style={{ width: size.emptyCircle, height: size.emptyCircle }}
      >
        <Icon name={icon} size={ICON} color={muted ? theme.muted : theme.primary} />
      </View>
      <Text className="mt-md text-center text-body text-muted">{text}</Text>
      {action ? (
        <View className="mt-lg">
          <Button title={action.label} onPress={action.onPress} testID={action.testID} />
        </View>
      ) : null}
    </View>
  );
}
