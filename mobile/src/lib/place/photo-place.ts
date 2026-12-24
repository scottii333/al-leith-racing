import { nameAt, numberAt, type OpenCopy } from './bytes';

/** The entry in a photo's notes (Exif) that says where the block with the place starts. */
const PLACE_ENTRY = 0x8825;
const ENTRY = 12;
/** How many bytes one value takes, by the kind of value (Exif 3.0, section 4.6.2). */
const VALUE_BYTES = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];

/** Blanks the block with the place in a photo's notes; the rest, such as which side is up, stays. */
export function blankPlaceNotes(notes: Uint8Array): void {
  const small = nameAt(notes, 0, 2) === 'II';
  const number = (at: number, length: number) => numberAt(notes, at, length, small);
  const entries = (block: number) =>
    Array.from({ length: number(block, 2) }, (_, index) => block + 2 + index * ENTRY);

  const pointer = entries(number(4, 4)).find((entry) => number(entry, 2) === PLACE_ENTRY);
  if (pointer === undefined) return;
  const block = number(pointer + 8, 4);
  const places = entries(block);
  for (const entry of places) {
    const length = (VALUE_BYTES[number(entry + 2, 2)] ?? 0) * number(entry + 4, 4);
    // A value of more than 4 bytes sits elsewhere, and the entry only says where.
    if (length > 4) notes.fill(0, number(entry + 8, 4), number(entry + 8, 4) + length);
  }
  notes.fill(0, block, block + 2 + places.length * ENTRY);
}

/** Goes through the parts at the start of a JPEG and blanks the place in its notes. */
export function cleanJpeg(copy: OpenCopy): void {
  let at = 2;
  while (at + 4 <= copy.size) {
    const head = copy.read(at, 10);
    const part = head[1] ?? 0;
    // 0xDA starts the picture itself; the notes always come before it.
    if (head[0] !== 0xff || part === 0xda) return;
    const length = numberAt(head, 2, 2);
    if (part === 0xe1 && nameAt(head, 4) === 'Exif') {
      const notes = copy.read(at + 10, length - 8);
      blankPlaceNotes(notes);
      copy.write(at + 10, notes);
    }
    at += 2 + length;
  }
}

/** The check number a PNG keeps after each part; a wrong one makes some readers refuse the photo. */
function pngCheck(bytes: Uint8Array): Uint8Array {
  let check = 0xffffffff;
  for (const byte of bytes) {
    check ^= byte;
    for (let bit = 0; bit < 8; bit += 1) check = (check >>> 1) ^ (check & 1 ? 0xedb88320 : 0);
  }
  check = ~check;
  return Uint8Array.of(check >>> 24, check >>> 16, check >>> 8, check);
}

/** Goes through the parts of a PNG and blanks the place in its notes. */
export function cleanPng(copy: OpenCopy): void {
  let at = 8;
  while (at + 12 <= copy.size) {
    const head = copy.read(at, 8);
    const length = numberAt(head, 0, 4);
    if (nameAt(head, 4) === 'eXIf') {
      const part = copy.read(at + 4, 4 + length);
      blankPlaceNotes(part.subarray(4));
      copy.write(at + 4, part);
      copy.write(at + 8 + length, pngCheck(part));
    }
    at += 12 + length;
  }
}
