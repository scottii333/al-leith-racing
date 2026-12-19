import type { PhotoChange } from '@/lib/change-photo';

/** What a form holds for a photo before Save: nothing chosen yet, a new photo, or the photo taken away. */
export type PhotoChoice = PhotoChange | undefined;

/** What the photo spot draws: the new photo from the phone, the photo already kept, or nothing. */
export type PhotoShown =
  { kind: 'picked'; uri: string } | { kind: 'kept'; url: string } | { kind: 'none' };

/** The photo to draw in the spot, from the one already kept and what was chosen since. */
export function photoShown(kept: string | undefined, choice: PhotoChoice): PhotoShown {
  if (choice?.kind === 'set') return { kind: 'picked', uri: choice.photo.uri };
  if (choice?.kind === 'remove') return { kind: 'none' };
  return kept ? { kind: 'kept', url: kept } : { kind: 'none' };
}

/** What taking the photo away means now: a removal when one is kept, else just forgetting the new choice. */
export function choiceAfterRemove(kept: string | undefined): PhotoChoice {
  return kept ? { kind: 'remove' } : undefined;
}

/** True when there is a photo to take away. */
export function canRemovePhoto(kept: string | undefined, choice: PhotoChoice): boolean {
  return photoShown(kept, choice).kind !== 'none';
}

/** True when the choice must be sent when the form is saved. */
export function hasPhotoChange(choice: PhotoChoice): choice is PhotoChange {
  return choice !== undefined;
}
