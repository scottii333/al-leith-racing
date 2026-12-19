import {
  Box,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuPopup,
  Host,
  RNHostView,
  Text,
} from '@expo/ui/jetpack-compose';
import { verticalScroll } from '@expo/ui/jetpack-compose/modifiers';
import { useState } from 'react';
import { Pressable } from 'react-native';

import { MoreFace } from '@/components/ui/more-face';
import { useScheme, useTheme } from '@/hooks/use-theme';

import { menuColors, type MoreAction, type MoreMenuProps } from './more-menu-actions';

export type { MoreAction, MoreMenuProps } from './more-menu-actions';

// Without this the menu loses the status bar's height and drifts from the button near the bottom.
const POPUP = { clippingEnabled: false };

/**
 * The glass "…" button with Material 3's drop-down menu opening from it, in our card, text and
 * error colours instead of the wallpaper's (decision 0074). Built like `@expo/ui`'s MenuView,
 * which cannot take colours.
 */
export function MoreMenu({
  label,
  actions,
  onSelect,
  onPhoto,
  chip,
  plain,
  testID,
}: MoreMenuProps) {
  const theme = useTheme();
  const scheme = useScheme();
  const [open, setOpen] = useState(false);
  const choose = (id: string) => {
    setOpen(false);
    onSelect(id);
  };

  return (
    <Host colorScheme={scheme} colorOverrides={menuColors(theme)} matchContents>
      <Box>
        <RNHostView matchContents>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            testID={testID}
            onPress={() => setOpen(true)}
            className="active:opacity-70"
          >
            <MoreFace plain={plain} onPhoto={onPhoto} chip={chip} />
          </Pressable>
        </RNHostView>
        <DropdownMenuPopup
          expanded={open}
          onDismissRequest={() => setOpen(false)}
          properties={POPUP}
          modifiers={[verticalScroll()]}
        >
          <DropdownMenuGroup shapes={{ index: 0, count: 1 }}>
            {actions.map((action, index) => (
              <MenuItem
                key={action.id}
                action={action}
                shape={{ index, count: actions.length }}
                danger={theme.error}
                onPress={choose}
              />
            ))}
          </DropdownMenuGroup>
        </DropdownMenuPopup>
      </Box>
    </Host>
  );
}

type MenuItemProps = {
  action: MoreAction;
  shape: { index: number; count: number };
  danger: string;
  onPress: (id: string) => void;
};

/** One choice; Material does not paint a destructive item red by itself. */
function MenuItem({ action, shape, danger, onPress }: MenuItemProps) {
  return (
    <DropdownMenuItem
      shape={shape}
      elementColors={action.destructive ? { textColor: danger } : undefined}
      onClick={() => onPress(action.id)}
    >
      <DropdownMenuItem.Text>
        <Text>{action.label}</Text>
      </DropdownMenuItem.Text>
    </DropdownMenuItem>
  );
}
