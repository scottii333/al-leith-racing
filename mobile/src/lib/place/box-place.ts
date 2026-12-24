import { nameAt, numberAt, type OpenCopy } from './bytes';

/** One box: HEIC photos and MP4 and MOV videos are boxes with a name, some with boxes inside (ISO 14496-12). */
type Box = { name: string; start: number; body: number; end: number };

/** The boxes between two places in the file. It stops at the first one that does not fit, as players do. */
function boxesIn(copy: OpenCopy, from: number, to: number): Box[] {
  const found: Box[] = [];
  let start = from;
  while (start + 8 <= to) {
    const head = copy.read(start, 16);
    const written = numberAt(head, 0, 4);
    // 1 means the length follows in 8 bytes, 0 means the box runs to the end.
    const length = written === 1 ? numberAt(head, 8, 8) : written || to - start;
    const body = start + (written === 1 ? 16 : 8);
    const end = start + length;
    if (end < body || end > to) break;
    found.push({ name: nameAt(head, 4), start, body, end });
    start = end;
  }
  return found;
}

/** Writes zeros between two places, never past the end of the file. */
function blank(copy: OpenCopy, from: number, to: number): void {
  const length = Math.min(to, copy.size) - from;
  if (length > 0) copy.write(from, new Uint8Array(length));
}

/** Empties a box and names it "free", which every player skips. */
function emptyBox(copy: OpenCopy, box: Box): void {
  copy.write(
    box.start + 4,
    Uint8Array.from('free', (letter) => letter.charCodeAt(0)),
  );
  blank(copy, box.body, box.end);
}

/** Notes about a video (place, phone, app) sit only in these boxes, and nothing in them is needed to play it. */
const VIDEO_NOTES = new Set(['udta', 'meta', 'uuid']);

function cleanVideo(copy: OpenCopy, box: Box): void {
  for (const inside of boxesIn(copy, box.body, box.end)) {
    if (VIDEO_NOTES.has(inside.name)) emptyBox(copy, inside);
    else if (inside.name === 'trak') cleanVideo(copy, inside);
  }
}

/** The notes of a HEIC photo: the camera's (Exif) and an editing app's (mime). Both can hold the place. */
const PHOTO_NOTES = new Set(['Exif', 'mime']);

/** The numbers of the items in a HEIC that are notes, from its list of items. */
function noteItems(copy: OpenCopy, list: Box): Set<number> {
  const first = list.body + (copy.read(list.body, 1)[0] === 0 ? 6 : 8);
  const notes = new Set<number>();
  for (const item of boxesIn(copy, first, list.end)) {
    const head = copy.read(item.body, 14);
    // Version 3 of an item writes its number in 4 bytes, the older ones in 2.
    const long = head[0] === 3;
    if (PHOTO_NOTES.has(nameAt(head, long ? 10 : 8))) notes.add(numberAt(head, 4, long ? 4 : 2));
  }
  return notes;
}

/** Goes through a HEIC's list of where each item sits and blanks the ones that are notes. */
function blankItems(copy: OpenCopy, places: Box, notes: Set<number>, inside: number): void {
  const bytes = copy.read(places.body, places.end - places.body);
  const version = bytes[0] ?? 0;
  let at = 4;
  const next = (length: number) => {
    at += length;
    return numberAt(bytes, at - length, length);
  };
  const sizes = next(2);
  const idBytes = version === 2 ? 4 : 2;
  for (let left = next(idBytes); left > 0 && at < bytes.length; left -= 1) {
    const isNote = notes.has(next(idBytes));
    // 1 means the item sits in the photo's own small store ("idat"), not at a place in the file.
    const base = version > 0 && (next(2) & 15) === 1 ? inside : 0;
    next(2);
    const start = base + next((sizes >> 4) & 15);
    for (let pieces = next(2); pieces > 0; pieces -= 1) {
      if (version > 0) next(sizes & 15);
      const from = start + next(sizes >> 12);
      const length = next((sizes >> 8) & 15);
      if (isNote) blank(copy, from, from + length);
    }
  }
}

function cleanHeic(copy: OpenCopy, box: Box): void {
  const parts = new Map(boxesIn(copy, box.body + 4, box.end).map((part) => [part.name, part]));
  const list = parts.get('iinf');
  const places = parts.get('iloc');
  if (list && places) {
    blankItems(copy, places, noteItems(copy, list), parts.get('idat')?.body ?? 0);
  }
}

/** Takes the place out of a HEIC, MP4 or MOV. False when the file is none of these. */
export function cleanBoxes(copy: OpenCopy): boolean {
  const boxes = boxesIn(copy, 0, copy.size);
  for (const box of boxes) {
    if (box.name === 'moov') cleanVideo(copy, box);
    if (box.name === 'meta') cleanHeic(copy, box);
    if (box.name === 'uuid') emptyBox(copy, box);
  }
  return boxes.some(({ name }) => name === 'moov' || name === 'meta');
}
