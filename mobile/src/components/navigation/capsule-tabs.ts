type Route = { key: string };

/** The tabs this person sees, in order: a hidden tab (a trainer's Trainers, an owner's +) is left out. */
export function visibleRoutes<R extends Route>(
  routes: R[],
  isHidden: (key: string) => boolean,
): R[] {
  return routes.filter((route) => !isHidden(route.key));
}

type TabPress = {
  focused: boolean;
  /** Tells the tab it was tapped; true when the tab handled the tap itself (the trainers' +). */
  emitPress: () => boolean;
  navigate: () => void;
};

/**
 * A tap on a tab: the tab hears it first, then the menu switches to it unless it is already chosen.
 * True when the menu switched, so a dragged highlight knows whether to go back.
 */
export function pressTab({ focused, emitPress, navigate }: TabPress): boolean {
  const handled = emitPress();
  if (focused || handled) return false;
  navigate();
  return true;
}
