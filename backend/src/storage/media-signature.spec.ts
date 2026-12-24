import { MEDIA_TYPES, type MediaContentType } from './media-types.js';
import { matchesType, SIGNATURE_BYTES } from './media-signature.js';

const bytes = (...values: number[]) => Uint8Array.from(values);
const ascii = (word: string) => [...word].map((c) => c.charCodeAt(0));
const box = (brand: string, at = 'ftyp') =>
  bytes(0, 0, 0, 0x18, ...ascii(at), ...ascii(brand));

const REAL: Record<MediaContentType, Uint8Array> = {
  'image/jpeg': bytes(0xff, 0xd8, 0xff, 0xe1, 0, 0x10),
  'image/png': bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0),
  'image/heic': box('heic'),
  'video/mp4': box('isom'),
  'video/quicktime': box('qt  '),
};

describe('matchesType', () => {
  it('reads only the first bytes it needs', () => {
    expect(SIGNATURE_BYTES).toBe(16);
  });

  it.each(Object.keys(MEDIA_TYPES) as MediaContentType[])(
    'accepts a real %s',
    (type) => {
      expect(matchesType(type, REAL[type])).toBe(true);
    },
  );

  it('refuses a file of one type declared as another', () => {
    for (const declared of Object.keys(MEDIA_TYPES) as MediaContentType[])
      for (const real of Object.keys(REAL) as MediaContentType[]) {
        const sameFamily =
          declared === real ||
          (declared.startsWith('video/') && real.startsWith('video/'));
        if (!sameFamily) expect(matchesType(declared, REAL[real])).toBe(false);
      }
  });

  it('refuses a document, a script and an empty file', () => {
    for (const head of [
      bytes(0x25, 0x50, 0x44, 0x46, 0x2d),
      bytes(...ascii('<?php echo 1;')),
      bytes(...ascii('MZ')),
      new Uint8Array(),
    ])
      for (const type of Object.keys(MEDIA_TYPES) as MediaContentType[])
        expect(matchesType(type, head)).toBe(false);
  });

  it('takes the other HEIC brands a phone may write, and old QuickTime files', () => {
    expect(matchesType('image/heic', box('mif1'))).toBe(true);
    expect(matchesType('image/heic', box('isom'))).toBe(false);
    expect(matchesType('video/quicktime', box('', 'moov'))).toBe(true);
  });
});
