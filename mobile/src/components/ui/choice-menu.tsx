import { SymbolView } from 'expo-symbols';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { palette, size, withAlpha } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type MenuOption = { key: string; label: string; selected: boolean };

type ChoiceMenuProps = {
  visible: boolean;
  title: string;
  /** What a screen reader says for the area outside the menu, which closes it. */
  closeLabel: string;
  options: readonly MenuOption[];
  onChoose: (key: string) => void;
  onClose: () => void;
  /** Where the menu's top edge sits on screen, just under the button that opened it. */
  top: number;
  /** The page's side gap, so the menu lines up with the button. */
  edge: number;
};

const MENU_WIDTH = size.sidePanel / 2.4;
// A light dimming behind the menu, so it reads as on top.
const SCRIM = withAlpha(palette.dark['hero-scrim'], 0.2);

/**
 * A small menu of our own under a button: a few choices, one tap, and it closes (approved owner
 * preview, screen 4b). Tapping outside closes it too.
 */
export function ChoiceMenu({
  visible,
  title,
  closeLabel,
  options,
  onChoose,
  onClose,
  top,
  edge,
}: ChoiceMenuProps) {
  const theme = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1">
        {/* Tapping outside closes the menu. A separate layer, so each choice stays its own button. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
          onPress={onClose}
          style={[StyleSheet.absoluteFill, { backgroundColor: SCRIM }]}
        />
        <View
          accessibilityRole="menu"
          className="absolute rounded-card border border-hairline bg-surface p-xs"
          style={{ top, end: edge, width: MENU_WIDTH }}
        >
          <Text className="px-sm pb-xs pt-sm text-eyebrow uppercase tracking-widest text-muted">
            {title}
          </Text>
          {options.map((option) => (
            <Pressable
              key={option.key}
              accessibilityRole="menuitem"
              accessibilityState={{ selected: option.selected }}
              onPress={() => onChoose(option.key)}
              className={`min-h-touch flex-row items-center justify-between rounded-md px-sm active:opacity-70 ${option.selected ? 'bg-tint' : ''}`}
            >
              <Text
                className={`text-label ${option.selected ? 'font-semibold text-primary' : 'text-foreground'}`}
              >
                {option.label}
              </Text>
              {option.selected ? (
                <SymbolView
                  name={{ ios: 'checkmark', android: 'check' }}
                  size={14}
                  weight="bold"
                  tintColor={theme.primary}
                />
              ) : null}
            </Pressable>
          ))}
        </View>
      </View>
    </Modal>
  );
}
