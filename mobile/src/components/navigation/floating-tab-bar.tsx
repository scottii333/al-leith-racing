import type { BottomTabBarProps, BottomTabNavigationOptions } from 'expo-router/js-tabs';
import { type ColorValue, Image, type ImageSourcePropType, Pressable, View } from 'react-native';

import { pressTab, visibleRoutes } from '@/components/navigation/capsule-tabs';
import { palette, radius, size, spacing, withAlpha } from '@/constants/theme';
import { useKeyboardOpen } from '@/hooks/use-keyboard-open';
import { useScheme, useTheme } from '@/hooks/use-theme';

/** The tab pictures are 28 on Android (decision 0056); the trainers' + is a larger circle. */
const ICON = 28;
const PLUS_ICON = 44;
const PILL = { width: 60, height: 48 };

type TabPicture = {
  src: { default: ImageSourcePropType; selected: ImageSourcePropType };
  renderingMode: 'original' | 'template';
};

/** A tab's icon for the capsule: its chosen picture when the tab is chosen. Only a flat (template) one is tinted. */
export function capsuleIcon(picture: TabPicture, large = false) {
  const side = large ? PLUS_ICON : ICON;
  return function CapsuleIcon({ focused, color }: { focused: boolean; color: ColorValue }) {
    return (
      <Image
        source={focused ? picture.src.selected : picture.src.default}
        style={{
          width: side,
          height: side,
          tintColor: picture.renderingMode === 'template' ? color : undefined,
        }}
      />
    );
  };
}

type TabButtonProps = {
  options: BottomTabNavigationOptions;
  focused: boolean;
  onPress: () => void;
  onLongPress: () => void;
};

function TabButton({ options, focused, onPress, onLongPress }: TabButtonProps) {
  const theme = useTheme();
  const pillColor = withAlpha(theme.primary, useScheme() === 'dark' ? 0.18 : 0.12);
  return (
    <Pressable
      role="tab"
      accessibilityLabel={options.tabBarAccessibilityLabel}
      accessibilityState={{ selected: focused }}
      testID={options.tabBarButtonTestID}
      onPress={onPress}
      onLongPress={onLongPress}
      className="min-h-touch flex-1 items-center justify-center active:opacity-70"
    >
      {/* A new key when the pill changes stops Android redrawing it with square corners. */}
      <View
        key={focused ? 'on' : 'off'}
        className="items-center justify-center rounded-full"
        style={{ ...PILL, backgroundColor: focused ? pillColor : 'transparent' }}
      >
        {options.tabBarIcon?.({ focused, color: theme.primary, size: ICON })}
      </View>
    </Pressable>
  );
}

/**
 * Android's bottom menu: a capsule floating above the page, like the iPhone's glass bar (decision
 * 0053). The page ends above it, so no screen needs extra room at the bottom.
 */
export function FloatingTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const theme = useTheme();
  const keyboardOpen = useKeyboardOpen();
  const chosen = state.routes[state.index]?.key;
  const routes = visibleRoutes(state.routes, (key) => descriptors[key]?.options.hidden === true);
  // Like Android's own bar: while typing, the keyboard needs the room and the menu is not used.
  if (keyboardOpen) return null;

  return (
    <View
      className="items-center px-md"
      style={{
        paddingTop: spacing.sm,
        paddingBottom: insets.bottom + spacing.compact,
        backgroundColor: theme.background,
      }}
    >
      <View
        role="tablist"
        className="w-full max-w-form flex-row items-center px-sm"
        // Set here, not as classes: Android draws the shadow only from a background set on the view itself.
        style={{
          height: size.tabBar,
          borderRadius: radius.full,
          borderWidth: spacing.hair,
          borderColor: theme.hairline,
          backgroundColor: theme.surface,
          elevation: 8,
          shadowColor: palette.light['hero-scrim'],
        }}
      >
        {routes.map((route) => {
          const focused = route.key === chosen;
          const press = () =>
            pressTab({
              focused,
              emitPress: () =>
                emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true })
                  .defaultPrevented,
              navigate: () => navigateToTab(route.key),
            });
          return (
            <TabButton
              key={route.key}
              options={descriptors[route.key]?.options ?? {}}
              focused={focused}
              onPress={press}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
            />
          );
        })}
      </View>
    </View>
  );
}
