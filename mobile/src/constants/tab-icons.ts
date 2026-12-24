import { type ImageSourcePropType, Platform } from 'react-native';

import type { ThemeScheme } from '@/constants/theme';

/** A tab's outline picture, and its solid one for when the tab is chosen. */
export type TabPicture = {
  src: { default: ImageSourcePropType; selected: ImageSourcePropType };
  /** "original" keeps a ready-coloured picture as drawn; the menu tints every other picture. */
  renderingMode?: 'original' | 'template';
};

function pair(defaultSrc: ImageSourcePropType, selected: ImageSourcePropType) {
  return { src: { default: defaultSrc, selected }, renderingMode: 'template' as const };
}

/**
 * Each bottom menu icon, the same Phosphor drawing on both phones (decision 0048). The phone's bar
 * only takes pictures, drawn by scripts/make-tab-icons.mjs in white for the bar to tint.
 */
export const tabIcons = {
  home: pair(
    require('../assets/icons/tabs/house.png'),
    require('../assets/icons/tabs/house-fill.png'),
  ),
  team: pair(
    require('../assets/icons/tabs/users-three.png'),
    require('../assets/icons/tabs/users-three-fill.png'),
  ),
  game: pair(
    require('../assets/icons/tabs/game-controller.png'),
    require('../assets/icons/tabs/game-controller-fill.png'),
  ),
  wins: pair(
    require('../assets/icons/tabs/trophy.png'),
    require('../assets/icons/tabs/trophy-fill.png'),
  ),
  updates: pair(
    require('../assets/icons/tabs/play-circle.png'),
    require('../assets/icons/tabs/play-circle-fill.png'),
  ),
  races: pair(
    require('../assets/icons/tabs/calendar-blank.png'),
    require('../assets/icons/tabs/calendar-blank-fill.png'),
  ),
  horses: pair(
    require('../assets/icons/tabs/horse.png'),
    require('../assets/icons/tabs/horse-fill.png'),
  ),
  account: pair(
    require('../assets/icons/tabs/user-circle.png'),
    require('../assets/icons/tabs/user-circle-fill.png'),
  ),
};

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
