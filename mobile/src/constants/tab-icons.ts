import { type ImageSourcePropType, Platform } from 'react-native';

import type { ThemeScheme } from '@/constants/theme';

/**
 * Each bottom menu icon, with a filled one for the chosen tab (docs/navigation.md). iPhone uses Apple's
 * SF Symbols; Android uses pictures drawn from Google's Material Symbols by scripts/make-tab-icons.py.
 */
export const tabIcons = {
  home: {
    sf: { default: 'house', selected: 'house.fill' },
    src: {
      default: require('../assets/icons/tabs/home.png'),
      selected: require('../assets/icons/tabs/home-filled.png'),
    },
  },
  team: {
    sf: { default: 'person.2', selected: 'person.2.fill' },
    src: {
      default: require('../assets/icons/tabs/groups.png'),
      selected: require('../assets/icons/tabs/groups-filled.png'),
    },
  },
  wins: {
    sf: { default: 'trophy', selected: 'trophy.fill' },
    src: {
      default: require('../assets/icons/tabs/emoji_events.png'),
      selected: require('../assets/icons/tabs/emoji_events-filled.png'),
    },
  },
  // Apple has no filled magnifying glass or calendar, so those two stay the same when chosen.
  search: { sf: 'magnifyingglass', src: require('../assets/icons/tabs/search.png') },
  updates: {
    sf: { default: 'play.rectangle.on.rectangle', selected: 'play.rectangle.on.rectangle.fill' },
    src: {
      default: require('../assets/icons/tabs/video_library.png'),
      selected: require('../assets/icons/tabs/video_library-filled.png'),
    },
  },
  races: {
    sf: 'calendar',
    src: {
      default: require('../assets/icons/tabs/event.png'),
      selected: require('../assets/icons/tabs/event-filled.png'),
    },
  },
  // Google has no horse, so Android uses our own horse head (approved by the owner).
  horses: { sf: 'figure.equestrian.sports', src: require('../assets/icons/horse-tab.png') },
  account: {
    sf: { default: 'person.crop.circle', selected: 'person.crop.circle.fill' },
    src: {
      default: require('../assets/icons/tabs/account_circle.png'),
      selected: require('../assets/icons/tabs/account_circle-filled.png'),
    },
  },
} as const;

/**
 * The trainers' + in the bottom menu. iPhone gets a ready-coloured circle, because its glass bar draws
 * every icon that is not chosen black; Android tints the filled square navy itself.
 */
export function plusTabIcon(scheme: ThemeScheme): {
  src: ImageSourcePropType;
  renderingMode: 'original' | 'template';
} {
  if (Platform.OS === 'android') {
    return { src: require('../assets/icons/tabs/add_box.png'), renderingMode: 'template' };
  }
  const src =
    scheme === 'dark'
      ? require('../assets/icons/tabs/plus-dark.png')
      : require('../assets/icons/tabs/plus-light.png');
  return { src, renderingMode: 'original' };
}
