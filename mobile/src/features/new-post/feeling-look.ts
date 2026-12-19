import type { IconName } from '@/components/ui/icon';
import type { Feeling } from '@/lib/data/update-feelings';

/** The drawing of each feeling, ours everywhere: in the card, the field and the update's line. */
export const FEELING_LOOK: Record<Feeling, { icon: IconName }> = {
  happy: { icon: 'smiley' },
  excited: { icon: 'confetti' },
  proud: { icon: 'trophy' },
  thankful: { icon: 'hand-heart' },
  hopeful: { icon: 'sun' },
  calm: { icon: 'leaf' },
  worried: { icon: 'smiley-nervous' },
  sad: { icon: 'smiley-sad' },
};
