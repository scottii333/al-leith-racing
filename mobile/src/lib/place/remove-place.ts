import { cleanBoxes } from './box-place';
import { nameAt, numberAt, type OpenCopy } from './bytes';
import { cleanJpeg, cleanPng } from './photo-place';

/**
 * Takes the place where a photo or video was taken out of the app's copy, without changing its length.
 * False when the file is of a kind the app does not know, so it must not leave the phone.
 */
export function removePlace(copy: OpenCopy): boolean {
  const start = copy.read(0, 4);
  if (numberAt(start, 0, 2) === 0xffd8) cleanJpeg(copy);
  else if (nameAt(start, 1, 3) === 'PNG') cleanPng(copy);
  else return cleanBoxes(copy);
  return true;
}
