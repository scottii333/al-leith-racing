/** The open copy of a chosen file: read or write some bytes at a place in it. A test gives plain bytes. */
export type OpenCopy = {
  size: number;
  read: (at: number, length: number) => Uint8Array;
  write: (at: number, bytes: Uint8Array) => void;
};

/** A whole number written in `length` bytes; most files put the big end first, some photos the small end. */
export function numberAt(bytes: Uint8Array, at: number, length: number, smallEndFirst = false) {
  let number = 0;
  for (let step = 0; step < length; step += 1) {
    const byte = bytes[at + (smallEndFirst ? length - 1 - step : step)] ?? 0;
    number = number * 256 + byte;
  }
  return number;
}

/** A short name in the file, such as "moov" or "Exif". */
export function nameAt(bytes: Uint8Array, at: number, length = 4): string {
  return String.fromCharCode(...bytes.subarray(at, at + length));
}
