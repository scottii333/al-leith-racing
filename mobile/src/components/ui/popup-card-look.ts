import { withAlpha } from '@/constants/theme';

/**
 * What a popup card is made of: glass lets the page show through, so nothing inside may paint a solid
 * fill over it. The chosen tile gets a faint tint of the text colour instead, as the wheel band does.
 */
export function popupCardLook(glass: boolean, foreground: string) {
  return {
    cardClass: glass ? '' : 'bg-surface',
    tileClass: (chosen: boolean) => (chosen && !glass ? 'bg-field' : ''),
    tileStyle: (chosen: boolean) =>
      chosen && glass ? { backgroundColor: withAlpha(foreground, 0.1) } : undefined,
  };
}
