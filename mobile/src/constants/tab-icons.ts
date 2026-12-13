import { type ImageSourcePropType, Platform } from 'react-native';

import type { ThemeScheme } from '@/constants/theme';

type Pair = [notChosen: ImageSourcePropType, chosen: ImageSourcePropType];

/**
 * Each bottom menu icon, the same 3D picture on both phones (decision 0056): matte grey when not
 * chosen, glossy navy when chosen (cream in dark mode). Made by scripts/make-tab-icons.mjs.
 */
const PICTURES = {
  home: {
    light: [
      require('../assets/icons/tabs/house-light-off.png'),
      require('../assets/icons/tabs/house-light-on.png'),
    ],
    dark: [
      require('../assets/icons/tabs/house-dark-off.png'),
      require('../assets/icons/tabs/house-dark-on.png'),
    ],
  },
  team: {
    light: [
      require('../assets/icons/tabs/users-three-light-off.png'),
      require('../assets/icons/tabs/users-three-light-on.png'),
    ],
    dark: [
      require('../assets/icons/tabs/users-three-dark-off.png'),
      require('../assets/icons/tabs/users-three-dark-on.png'),
    ],
  },
  wins: {
    light: [
      require('../assets/icons/tabs/trophy-light-off.png'),
      require('../assets/icons/tabs/trophy-light-on.png'),
    ],
    dark: [
      require('../assets/icons/tabs/trophy-dark-off.png'),
      require('../assets/icons/tabs/trophy-dark-on.png'),
    ],
  },
  search: {
    light: [
      require('../assets/icons/tabs/magnifying-glass-light-off.png'),
      require('../assets/icons/tabs/magnifying-glass-light-on.png'),
    ],
    dark: [
      require('../assets/icons/tabs/magnifying-glass-dark-off.png'),
      require('../assets/icons/tabs/magnifying-glass-dark-on.png'),
    ],
  },
  updates: {
    light: [
      require('../assets/icons/tabs/play-circle-light-off.png'),
      require('../assets/icons/tabs/play-circle-light-on.png'),
    ],
    dark: [
      require('../assets/icons/tabs/play-circle-dark-off.png'),
      require('../assets/icons/tabs/play-circle-dark-on.png'),
    ],
  },
  races: {
    light: [
      require('../assets/icons/tabs/calendar-blank-light-off.png'),
      require('../assets/icons/tabs/calendar-blank-light-on.png'),
    ],
    dark: [
      require('../assets/icons/tabs/calendar-blank-dark-off.png'),
      require('../assets/icons/tabs/calendar-blank-dark-on.png'),
    ],
  },
  horses: {
    light: [
      require('../assets/icons/tabs/horse-light-off.png'),
      require('../assets/icons/tabs/horse-light-on.png'),
    ],
    dark: [
      require('../assets/icons/tabs/horse-dark-off.png'),
      require('../assets/icons/tabs/horse-dark-on.png'),
    ],
  },
  account: {
    light: [
      require('../assets/icons/tabs/user-circle-light-off.png'),
      require('../assets/icons/tabs/user-circle-light-on.png'),
    ],
    dark: [
      require('../assets/icons/tabs/user-circle-dark-off.png'),
      require('../assets/icons/tabs/user-circle-dark-on.png'),
    ],
  },
} satisfies Record<string, Record<ThemeScheme, Pair>>;

export type TabIconName = keyof typeof PICTURES;

/** A tab's pictures for this theme, shown in their own colours so the bar does not tint them. */
export function tabIcon(name: TabIconName, scheme: ThemeScheme) {
  const [notChosen, chosen] = PICTURES[name][scheme];
  return { src: { default: notChosen, selected: chosen }, renderingMode: 'original' as const };
}

/**
 * The trainers' + in the bottom menu. iPhone gets a ready-coloured circle, because its glass bar draws
 * every icon that is not chosen black; Android tints the white one navy itself.
 */
export function plusTabIcon(scheme: ThemeScheme): {
  src: ImageSourcePropType;
  renderingMode: 'original' | 'template';
} {
  if (Platform.OS === 'android') {
    return { src: require('../assets/icons/tabs/plus-circle-fill.png'), renderingMode: 'template' };
  }
  const src =
    scheme === 'dark'
      ? require('../assets/icons/tabs/plus-dark.png')
      : require('../assets/icons/tabs/plus-light.png');
  return { src, renderingMode: 'original' };
}
