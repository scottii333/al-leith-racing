import tokens from '@/constants/tokens.json';

/** On a phone a card takes most of the width, so a sliver of the next card shows and invites a swipe. */
const PHONE_SHARE = 0.82;
/** On a tablet a card would be huge at that share, so two or three cards fit on the screen. */
const TABLET_SHARE = 0.45;

/** How wide one news card is, from the width of the screen. Kept apart so it can be tested without a phone. */
export function newsCardWidth(screenWidth: number): number {
  const share = screenWidth >= tokens.screens.tablet ? TABLET_SHARE : PHONE_SHARE;
  return Math.round(screenWidth * share);
}
