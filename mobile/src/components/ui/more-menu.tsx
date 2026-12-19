import { MenuView } from '@expo/ui/community/menu';
import { View } from 'react-native';

import { MoreFace } from '@/components/ui/more-face';

import { menuActions, type MoreMenuProps } from './more-menu-actions';

export type { MoreAction, MoreMenuProps } from './more-menu-actions';

/**
 * The glass "…" button with the iPhone's own pull-down menu opening from it (SwiftUI, through
 * `@expo/ui`). Android has its own file, `more-menu.android.tsx` (decision 0074).
 */
export function MoreMenu({
  label,
  actions,
  onSelect,
  title,
  onPhoto,
  chip,
  plain,
  testID,
}: MoreMenuProps) {
  return (
    <MenuView
      title={title}
      actions={menuActions(actions)}
      onPressAction={({ nativeEvent }) => onSelect(nativeEvent.event)}
    >
      {/* VoiceOver's double tap reaches the menu as a tap, so the button needs no action of its own. */}
      <View accessible accessibilityRole="button" accessibilityLabel={label} testID={testID}>
        <MoreFace plain={plain} onPhoto={onPhoto} chip={chip} interactive={false} />
      </View>
    </MenuView>
  );
}
