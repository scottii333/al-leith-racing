import { useWindowDimensions } from 'react-native';

import tokens from '@/constants/tokens.json';

/** The kinds of screen a layout cares about, from the window's width (so it follows rotation). */
export function screenSize(width: number) {
  return {
    width,
    /** 744 and wider: iPad mini upright and larger. */
    isTablet: width >= tokens.screens.tablet,
    /** 1024 and wider: a tablet turned sideways, where two columns fit side by side. */
    isWide: width >= tokens.size.wide,
  };
}

/** Phone, tablet or wide tablet, updated when the device turns. */
export function useScreenSize() {
  return screenSize(useWindowDimensions().width);
}
