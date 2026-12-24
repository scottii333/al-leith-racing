import type { OpenCopy } from './bytes';
import samples from './place-samples.json';
import { removePlace } from './remove-place';

// Real files made on a Mac, each with the place 25.1562 north, 55.3012 east written in it.
const file = (name: keyof typeof samples) =>
  Uint8Array.from(atob(samples[name]), (letter) => letter.charCodeAt(0));
const text = (bytes: Uint8Array) => String.fromCharCode(...bytes);
const bytesOf = (letters: string) => Uint8Array.from(letters, (letter) => letter.charCodeAt(0));

/** A file in memory that, like a file on the phone, gives fewer bytes at its end and never grows. */
function open(bytes: Uint8Array): OpenCopy {
  return {
    size: bytes.length,
    read: (at, length) => bytes.slice(at, at + length),
    write: (at, added) => bytes.set(added, at),
  };
}

/** The place as each kind of file writes it: degrees and minutes, words, or a short number. */
const DEGREES = '\x00\x00\x00\x19\x00\x00\x00\x01\x00\x00\x00\x09\x00\x00\x00\x01';
const WORDS = '+25.1562+055.3012';
const SHORT = '\x00\x37\x4d\x1b\x00\x19\x27\xfc';

describe('removePlace', () => {
  it.each([
    ['jpg', DEGREES],
    ['png', DEGREES],
    ['heic', DEGREES],
    ['mov', WORDS],
    ['mp4', SHORT],
  ] as const)('takes the place out of a %s and keeps its length', (name, place) => {
    const bytes = file(name);
    const length = bytes.length;
    expect(text(bytes)).toContain(place);

    expect(removePlace(open(bytes))).toBe(true);
    expect(text(bytes)).not.toContain(place);
    expect(bytes).toHaveLength(length);
  });

  it.each(['jpg', 'png', 'heic', 'mov', 'mp4'] as const)(
    'changes nothing more when a %s is sent a second time',
    (name) => {
      const once = file(name);
      removePlace(open(once));
      const twice = once.slice();
      expect(removePlace(open(twice))).toBe(true);
      expect(twice).toEqual(once);
    },
  );

  it('keeps which side is up in a JPEG, and every byte of the picture', () => {
    const before = file('jpg');
    const after = before.slice();
    removePlace(open(after));
    // The notes come first; the picture starts at the FF DA mark.
    const picture = text(before).indexOf('\xff\xda');
    expect(after.slice(picture)).toEqual(before.slice(picture));
    // Entry 0112 is the side that is up; 6 means a quarter turn.
    const side = '\x01\x12\x00\x03\x00\x00\x00\x01\x00\x06';
    expect(text(after)).toContain(side);
  });

  it('reads notes that write the small end first', () => {
    // One JPEG part: notes with one entry (the place), whose latitude sits after the list.
    const notes = [
      'II*\0\x08\0\0\0',
      '\x01\0\x25\x88\x04\0\x01\0\0\0\x1a\0\0\0\0\0\0\0',
      '\x01\0\x02\0\x05\0\x01\0\0\0\x2c\0\0\0\0\0\0\0',
      'LATITUDE',
    ].join('');
    const bytes = bytesOf(`\xff\xd8\xff\xe1\0\x3cExif\0\0${notes}\xff\xda`);
    expect(removePlace(open(bytes))).toBe(true);
    expect(text(bytes)).not.toContain('LATITUDE');
    expect(text(bytes).endsWith('\xff\xda')).toBe(true);
  });

  it('leaves the pictures and sound of a video as they were', () => {
    const before = file('mov');
    const after = before.slice();
    removePlace(open(after));
    const notes = text(before).lastIndexOf('meta') - 4;
    expect(after.slice(0, notes)).toEqual(before.slice(0, notes));
    expect(text(after.slice(notes + 4, notes + 8))).toBe('free');
  });

  it('finds the notes of one track, and those behind a very long picture part', () => {
    const box = (name: string, inside: string) =>
      `\0\0\0${String.fromCharCode(inside.length + 8)}${name}${inside}`;
    const long = '\0\0\0\x01mdat\0\0\0\0\0\0\0\x14abcd';
    const bytes = bytesOf(`${long}${box('moov', box('trak', box('udta', WORDS)))}`);
    expect(removePlace(open(bytes))).toBe(true);
    expect(text(bytes)).not.toContain(WORDS);
    expect(text(bytes)).toContain('abcd');
  });

  it('says no to a file it does not know, so it is never sent', () => {
    expect(removePlace(open(bytesOf('GIF89a and more')))).toBe(false);
    expect(removePlace(open(bytesOf('RIFF\0\0\0\0WEBPVP8 ')))).toBe(false);
    expect(removePlace(open(new Uint8Array(0)))).toBe(false);
  });
});
