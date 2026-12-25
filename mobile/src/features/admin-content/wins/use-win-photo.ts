import { useState } from 'react';

import { usePhotoPicker } from '@/hooks/use-photo-picker';
import {
  useChangeWinPhoto,
  type WinPhotoSlot,
  winAfterPhoto,
} from '@/lib/api/admin-content-wins-photo';
import type { AdminWin } from '@/lib/api/admin-content-wins';
import { photoDone } from '@/lib/change-photo';
import type { PickedPhoto } from '@/lib/pick-photo';

/** Where a photo send stands: nothing going on, on its way, did not arrive, today's limit is reached, or its description is missing. */
export type PhotoState = 'idle' | 'sending' | 'failed' | 'daily-files' | 'alt';

type UseWinPhoto = {
  win: AdminWin;
  slot: WinPhotoSlot;
  /** Called with the saved win once our server kept the photo, so the editor moves its version on. */
  onSaved: (win: AdminWin) => void;
};

/** The photo's English description, as our server already holds it. */
function hasAlt(win: AdminWin, slot: WinPhotoSlot): boolean {
  return slot === 'photo' ? Boolean(win.photoAltEn) : Boolean(win.newsPhotoAltEn);
}

/**
 * Picks and sends one photo of a saved win right away (our server needs the description saved
 * first, so a win without one says so). The old photo stays until the new one is kept.
 */
export function useWinPhoto({ win, slot, onSaved }: UseWinPhoto) {
  const change = useChangeWinPhoto();
  const [state, setState] = useState<PhotoState>('idle');
  const [last, setLast] = useState<PickedPhoto>();

  const send = async (photo: PickedPhoto) => {
    if (!hasAlt(win, slot)) return setState('alt');
    setLast(photo);
    setState('sending');
    const result = await change(win.id, slot, { kind: 'set', photo });
    if (result === 'daily-files') return setState(result);
    if (!photoDone(result)) return setState('failed');
    setState('idle');
    const saved = winAfterPhoto(result);
    if (saved) onSaved(saved);
  };

  const pick = usePhotoPicker((photo) => void send(photo));
  return { state, pick, retry: () => last && void send(last) };
}
