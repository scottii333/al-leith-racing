import { withAlpha } from '@/constants/theme';

/**
 * What a popup card is made of: the same fill and edge as the box that opens it, so the two read as
 * one family. A chosen tile gets a faint tint of the text colour, as the wheel band does.
 */
export function popupCardLook(foreground: string) {
  return {
    cardClass: 'bg-field',
    edgeClass: 'border border-field-edge',
    tileStyle: (chosen: boolean) =>
      chosen ? { backgroundColor: withAlpha(foreground, 0.1) } : undefined,
  };
}
