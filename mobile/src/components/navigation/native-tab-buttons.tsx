import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useRef } from 'react';
import { I18nManager, Image, type ImageSourcePropType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassTabBar, type GlassTab, type GlassTabBarHandle } from '../../../modules/glass-tab-bar';
import { pressRoute, visibleRoutes } from '@/components/navigation/capsule-tabs';
import { size, spacing } from '@/constants/theme';
import type { TabPicture } from '@/constants/tab-icons';
import { useTheme } from '@/hooks/use-theme';

/** Phosphor's tab drawings are 28 points (decision 0048): the size for a picture that does not give its own. */
const ICON = 28;

export type NativeTabButtonsProps = BottomTabBarProps & {
  /** Each tab's pictures, by the tab's route name. */
  pictures: Record<string, TabPicture>;
};

/** A picture's address, and the size it was drawn at: 28 for a tab, larger for the trainers' +. */
function drawn(source: ImageSourcePropType): { uri: string; size?: number } {
  const asset = Image.resolveAssetSource(source);
  return { uri: asset?.uri ?? '', size: asset?.width };
}

/**
 * The public menu's tabs on iPhone with iOS 26 or newer: Apple's own bar, so the glass, the lens that
 * follows a finger and the screen-reader tabs are Apple's (decision 0062).
 */
export function NativeTabButtons({ pictures, ...props }: NativeTabButtonsProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const bar = useRef<GlassTabBarHandle>(null);
  const { state, descriptors } = props;
  const chosen = state.routes[state.index]?.key;
  const routes = visibleRoutes(state.routes, (key) => descriptors[key]?.options.hidden === true);
  const items: GlassTab[] = routes.flatMap((route) => {
    const picture = pictures[route.name];
    if (!picture) return [];
    const options = descriptors[route.key]?.options;
    // Apple reads a tab's red number by itself, so its bar gets the plain name (`title`) when a tab has one.
    const label = options?.title ?? options?.tabBarAccessibilityLabel ?? route.name;
    const { uri: icon, size } = drawn(picture.src.default);
    const selectedIcon = drawn(picture.src.selected).uri;
    const keepsOwnColour = picture.renderingMode === 'original';
    const number = options?.tabBarBadge;
    const badge = number === undefined ? undefined : String(number);
    return [{ key: route.key, label, icon, selectedIcon, size, keepsOwnColour, badge }];
  });

  // A tab that opens a page instead (Sign in) does not switch, so the bar shows the chosen tab again.
  const select = (key: string) => {
    if (!pressRoute(props, key, chosen)) void bar.current?.restoreSelection();
  };

  if (!GlassTabBar) return null;
  return (
    <GlassTabBar
      ref={bar}
      items={items}
      selectedKey={chosen}
      iconSize={ICON}
      tint={theme.primary}
      badgeColor={theme.badge}
      rightToLeft={I18nManager.isRTL}
      onSelect={(event) => select(event.nativeEvent.key)}
      // Room for Apple's bar to pick its own height above the home bar; the empty part lets taps through.
      style={{ width: '100%', height: size.tabBar + insets.bottom + spacing.lg }}
    />
  );
}
