import { requireNativeView, requireOptionalNativeModule } from 'expo';
import type { ComponentType, Ref } from 'react';
import { Platform, type ViewProps } from 'react-native';

/** One tab: its name for screen readers, and the addresses of its outline and solid pictures. */
export type GlassTab = {
  key: string;
  label: string;
  icon: string;
  selectedIcon: string;
  /** The picture's size in points; without it the bar's `iconSize` is used. */
  size?: number;
  /** A ready-coloured picture (the trainers' +) is shown as drawn instead of tinted. */
  keepsOwnColour?: boolean;
};

export type GlassTabBarHandle = {
  /** Shows the chosen tab again, after a tab that opens a page instead (Sign in) was tapped. */
  restoreSelection: () => Promise<void>;
};

export type GlassTabBarProps = ViewProps & {
  items: GlassTab[];
  selectedKey?: string;
  /** The pictures' usual size in points. */
  iconSize: number;
  tint: string;
  rightToLeft: boolean;
  onSelect: (event: { nativeEvent: { key: string } }) => void;
  ref?: Ref<GlassTabBarHandle>;
};

/** An app built before this module was added lacks it: the menu then falls back to the app's capsule. */
const inThisBuild = Platform.OS === 'ios' && requireOptionalNativeModule('GlassTabBar') !== null;

/** Apple's own tab bar, used on its own so the app can shrink it (iPhone only; null elsewhere). */
export const GlassTabBar: ComponentType<GlassTabBarProps> | null = inThisBuild
  ? requireNativeView<GlassTabBarProps>('GlassTabBar')
  : null;
