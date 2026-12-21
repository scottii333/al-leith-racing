import type { Href } from 'expo-router';

type Navigator = {
  canGoBack: () => boolean;
  back: () => void;
  replace: (href: Href) => void;
};

/**
 * The public menu's Account tab for a signed-in person: back to the members' tab they left, or to
 * Updates when nothing is under the public pages (issue 583).
 */
export function leavePublicPages(navigator: Navigator) {
  if (navigator.canGoBack()) navigator.back();
  else navigator.replace('/members/home');
}
