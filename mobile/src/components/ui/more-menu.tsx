import { MenuView, type MenuComponentRef } from '@expo/ui/community/menu';
import { useRef } from 'react';
import { Platform, View } from 'react-native';

import { GlassPillFace } from '@/components/ui/glass-pill';
import { useTheme } from '@/hooks/use-theme';

import { menuActions, type MoreAction } from './more-menu-actions';

export type { MoreAction } from './more-menu-actions';

type MoreMenuProps = {
  /** What a screen reader says for the "…" button, such as "More". */
  label: string;
  actions: readonly MoreAction[];
  onSelect: (id: string) => void;
  /** Shown above the choices on iPhone, such as the name of what they act on. */
  title?: string;
  /** True when the button sits on a photo, as on GlassPill. */
  onPhoto?: boolean;
  /** For screen tests; it sits on the button, which every screen reader and test tool can see. */
  testID?: string;
};

/**
 * The glass "…" button with the phone's own menu opening from it: SwiftUI's pull-down menu on
 * iPhone, Material 3's drop-down menu on Android (decision 0074).
 */
export function MoreMenu({ label, actions, onSelect, title, onPhoto, testID }: MoreMenuProps) {
  const theme = useTheme();
  const menu = useRef<MenuComponentRef>(null);
  const os = Platform.OS === 'ios' ? 'ios' : 'android';

  return (
    <MenuView
      ref={menu}
      title={title}
      actions={menuActions(actions, os, theme.error)}
      onPressAction={({ nativeEvent }) => onSelect(nativeEvent.event)}
    >
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel={label}
        testID={testID}
        {...(os === 'android' ? TALKBACK_OPENS : {})}
        onAccessibilityAction={() => menu.current?.show()}
      >
        <GlassPillFace icon="more" onPhoto={onPhoto} interactive={false} />
      </View>
    </MenuView>
  );
}

/**
 * Android's menu opens from a touch only, so a TalkBack double tap opens it here. VoiceOver's
 * double tap already reaches the iPhone's menu as a tap, so the iPhone needs none.
 */
const TALKBACK_OPENS = { accessibilityActions: [{ name: 'activate' as const }] };
