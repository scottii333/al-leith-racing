import type { MediaContentType } from './media-types.js';

// How many bytes at the start of a file are enough to tell what it really is.
export const SIGNATURE_BYTES = 16;

const startsWith = (head: Uint8Array, expected: number[], at = 0) =>
  expected.every((byte, i) => head[at + i] === byte);

const text = (head: Uint8Array, at: number, length: number) =>
  Buffer.from(head.subarray(at, at + length)).toString('latin1');

const HEIC_BRANDS = [
  'heic',
  'heix',
  'hevc',
  'hevx',
  'heim',
  'heis',
  'mif1',
  'msf1',
];
// Old QuickTime files may start with one of these boxes instead of "ftyp".
const MOV_BOXES = ['moov', 'wide', 'mdat', 'free', 'skip'];

// An mp4 or QuickTime file starts with an "ftyp" box whose brand is not one of the photo brands.
const isVideoBox = (head: Uint8Array) =>
  text(head, 4, 4) === 'ftyp' && !HEIC_BRANDS.includes(text(head, 8, 4));

// The declared type is only what the uploader says, so the first bytes of the stored file must agree with it.
export function matchesType(type: MediaContentType, head: Uint8Array): boolean {
  switch (type) {
    case 'image/jpeg':
      return startsWith(head, [0xff, 0xd8, 0xff]);
    case 'image/png':
      return startsWith(head, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case 'image/heic':
      return (
        text(head, 4, 4) === 'ftyp' && HEIC_BRANDS.includes(text(head, 8, 4))
      );
    case 'video/mp4':
      return isVideoBox(head);
    case 'video/quicktime':
      return isVideoBox(head) || MOV_BOXES.includes(text(head, 4, 4));
  }
}
