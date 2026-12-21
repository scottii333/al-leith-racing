import type { Href } from 'expo-router';

type RootStack = { canGoBack: () => boolean; goBack: () => void };

type Leaving = {
  /** The screen stack that holds the public pages; its Back closes them whichever public tab is chosen. */
  rootStack: RootStack | undefined;
  replace: (href: Href) => void;
};

/**
 * The public menu's Account tab for a signed-in person: close the public pages and show the members'
 * tab they left, or Updates when nothing is under them (issue 583). It never asks the tabs to go
 * back, because that only switches to Home first.
 */
export function leavePublicPages({ rootStack, replace }: Leaving) {
  if (rootStack?.canGoBack()) rootStack.goBack();
  else replace('/members/home');
}
