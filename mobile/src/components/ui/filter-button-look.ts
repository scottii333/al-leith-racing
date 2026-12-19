import type { ThemeColor } from '@/constants/theme';

type FilterButtonLook = { box: string; icon: ThemeColor };

/** Cream with a dark icon at rest; the main colour with a light icon once a choice is on (canvas). */
export function filterButtonLook(count: number): FilterButtonLook {
  return count > 0
    ? { box: 'bg-primary', icon: 'on-primary' }
    : { box: 'bg-tint', icon: 'foreground' };
}
