import { isMediaKey, mediaKeyPrefix } from './media-rules.js';

const trainer = '0b9c1c3e-5c3a-4f0e-9d51-3d9a6f1f2a10';
const file = '7a1f2b3c-4d5e-4f60-8a71-92b3c4d5e6f7';

describe('media rules', () => {
  it('knows the keys the server makes and nothing else', () => {
    expect(isMediaKey(`${mediaKeyPrefix(trainer)}${file}.jpg`)).toBe(true);
    expect(isMediaKey(`${mediaKeyPrefix(trainer)}${file}.mov`)).toBe(true);
    expect(isMediaKey(`${mediaKeyPrefix(trainer)}${file}.exe`)).toBe(false);
    expect(isMediaKey(`${mediaKeyPrefix(trainer)}../${file}.jpg`)).toBe(false);
    expect(isMediaKey(`other/${trainer}/${file}.jpg`)).toBe(false);
    expect(isMediaKey(`sample:clip.mp4`)).toBe(false);
  });
});
