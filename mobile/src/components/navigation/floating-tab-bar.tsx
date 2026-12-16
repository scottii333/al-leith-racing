import { isLiquidGlassAvailable } from 'expo-glass-effect';
import type { BottomTabBarProps, BottomTabNavigationOptions } from 'expo-router/js-tabs';
import { useState } from 'react';
import { type ColorValue, Image, Platform, Pressable, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';

import { GlassTabBar } from '../../../modules/glass-tab-bar';
import { pressRoute, visibleRoutes } from '@/components/navigation/capsule-tabs';
import { useMenuDrag } from '@/components/navigation/menu-drag';
import { NativeTabButtons } from '@/components/navigation/native-tab-buttons';
import { ShrinkingCapsule } from '@/components/navigation/shrinking-capsule';
import { settlePill, SlidingPill, usePillMotion } from '@/components/navigation/sliding-pill';
import { CountBadge } from '@/components/ui/count-badge';
import type { TabPicture } from '@/constants/tab-icons';
import { withAlpha } from '@/constants/theme';
import { useKeyboardOpen } from '@/hooks/use-keyboard-open';
import { useScheme, useTheme } from '@/hooks/use-theme';

/** Phosphor's tab drawings are 28 in the capsule (decision 0048); the trainers' + is a larger circle. */
const ICON = 28;
const PLUS_ICON = 44;

type Route = BottomTabBarProps['state']['routes'][number];

/** A tab's icon for the capsule: the solid drawing when the tab is chosen, the outline otherwise. */
export function capsuleIcon(picture: TabPicture, large = false) {
  const side = large ? PLUS_ICON : ICON;
  return function CapsuleIcon({ focused, color }: { focused: boolean; color: ColorValue }) {
    return (
      <Image
        source={focused ? picture.src.selected : picture.src.default}
        // A ready-coloured picture (the trainers' + on iPhone) keeps its own colours.
        style={{
          width: side,
          height: side,
          tintColor: picture.renderingMode === 'original' ? undefined : color,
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

/** VoiceOver ignores the "tab" role, so on iPhone each tab is a button inside a tab bar, as in Expo Router's own bar. */
const TAB_ROLE = Platform.OS === 'ios' ? 'button' : 'tab';

function TabButton({ options, focused, onPress, onLongPress }: TabButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      role={TAB_ROLE}
      accessibilityLabel={options.tabBarAccessibilityLabel}
      accessibilityState={{ selected: focused }}
      // An icon-only menu: with large text, holding a tab shows its name in large type.
      accessibilityShowsLargeContentViewer
      accessibilityLargeContentTitle={options.tabBarAccessibilityLabel}
      testID={options.tabBarButtonTestID}
      onPress={onPress}
      onLongPress={onLongPress}
      className="min-h-touch flex-1 items-center justify-center self-stretch active:opacity-70"
    >
      <View>
        {options.tabBarIcon?.({ focused, color: theme.primary, size: ICON })}
        {options.tabBarBadge === undefined ? null : (
          <CountBadge figures={String(options.tabBarBadge)} />
        )}
      </View>
    </Pressable>
  );
}

/** The app's own tabs: the highlight glides, and press-and-slide switches tabs. */
function CapsuleButtons({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const theme = useTheme();
  const pillColor = withAlpha(theme.primary, useScheme() === 'dark' ? 0.18 : 0.12);
  const [width, setWidth] = useState(0);
  const chosen = state.routes[state.index]?.key;
  const routes = visibleRoutes(state.routes, (key) => descriptors[key]?.options.hidden === true);
  const chosenIndex = routes.findIndex((route) => route.key === chosen);
  const motion = usePillMotion({ index: chosenIndex, count: routes.length, width });

  const press = (route: Route) => pressRoute({ emitter, navigateToTab }, route.key, chosen);
  // A drag that ends on the chosen tab, or on Sign in, leaves the highlight where it was.
  const release = (index: number) => {
    const route = routes[index];
    if (index === chosenIndex || !route || !press(route)) settlePill(motion);
  };
  const drag = useMenuDrag({ motion, count: routes.length, width, onRelease: release });

  return (
    <GestureDetector gesture={drag}>
      <View
        className="flex-1 flex-row items-center self-stretch"
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      >
        <SlidingPill motion={motion} color={pillColor} />
        {routes.map((route) => (
          <TabButton
            key={route.key}
            options={descriptors[route.key]?.options ?? {}}
            focused={route.key === chosen}
            onPress={() => press(route)}
            onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
          />
        ))}
      </View>
    </GestureDetector>
  );
}

type FloatingTabBarProps = BottomTabBarProps & {
  /** Each tab's pictures by route name, for Apple's own bar on newer iPhones. */
  pictures: Record<string, TabPicture>;
};

/** Apple's own bar comes with iOS 26's glass; older iPhones and Android keep the app's capsule. */
const SYSTEM_BAR = Platform.OS === 'ios' && GlassTabBar !== null && isLiquidGlassAvailable();

/**
 * The bottom menu of the public pages and the members' area, on both phones: it floats over the page
 * and shrinks while scrolling down (decisions 0061 and 0069).
 */
export function FloatingTabBar({ pictures, ...props }: FloatingTabBarProps) {
  // On Android the menu would sit on the keyboard, so it fades away. On iPhone the keyboard covers it, as in Apple's apps; a fade there breaks Apple's glass.
  const hidden = useKeyboardOpen() && Platform.OS === 'android';

  return (
    <ShrinkingCapsule
      chosen={props.state.routes[props.state.index]?.key}
      systemBar={SYSTEM_BAR}
      hidden={hidden}
    >
      {SYSTEM_BAR ? (
        <NativeTabButtons {...props} pictures={pictures} />
      ) : (
        <CapsuleButtons {...props} />
      )}
    </ShrinkingCapsule>
  );
}
