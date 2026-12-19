import type { IconName } from '@/components/ui/icon';
import type { MenuIcon } from '@/components/ui/more-menu-actions';
import type { Feeling } from '@/lib/data/update-feelings';

/** The drawing of each feeling: ours in the field, the phone's own symbol in the iPhone menu. */
export const FEELING_LOOK: Record<Feeling, { icon: IconName; symbol: MenuIcon }> = {
  happy: { icon: 'smiley', symbol: 'face.smiling' },
  excited: { icon: 'confetti', symbol: 'party.popper' },
  proud: { icon: 'trophy', symbol: 'trophy' },
  thankful: { icon: 'hand-heart', symbol: 'hands.clap' },
  hopeful: { icon: 'sun', symbol: 'sun.max' },
  calm: { icon: 'leaf', symbol: 'leaf' },
  worried: { icon: 'smiley-nervous', symbol: 'cloud.rain' },
  sad: { icon: 'smiley-sad', symbol: 'face.dashed' },
};
