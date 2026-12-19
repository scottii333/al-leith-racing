import { PHOTO_KEY, photoKeyPrefix, photoTypeOfKey } from './photo-rules.js';

const ID = '3f2b8c1e-5a47-4d6e-9b0a-1c2d3e4f5a6b';
const FILE = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';

describe('photo folders', () => {
  it('keeps public content photos under content/<kind>/<id>/', () => {
    expect(photoKeyPrefix('content-trainers', ID)).toBe(
      `content/trainers/${ID}/`,
    );
    expect(photoKeyPrefix('content-wins', ID)).toBe(`content/wins/${ID}/`);
    expect(photoKeyPrefix('content-wins-news', ID)).toBe(
      `content/wins-news/${ID}/`,
    );
    expect(photoKeyPrefix('horses', ID)).toBe(`horses/${ID}/`);
  });

  it('accepts only keys the server makes, for every folder', () => {
    for (const folder of [
      'horses',
      'profiles',
      'content/trainers',
      'content/wins',
      'content/wins-news',
    ]) {
      expect(PHOTO_KEY.test(`${folder}/${ID}/${FILE}.heic`)).toBe(true);
    }
  });

  it('refuses other content folders, deeper paths, videos and odd endings', () => {
    for (const key of [
      `content/horses/${ID}/${FILE}.jpg`,
      `content/${ID}/${FILE}.jpg`,
      `content/wins/../${ID}/${FILE}.jpg`,
      `content/wins/${ID}/x/${FILE}.jpg`,
      `content/wins/${ID}/${FILE}.mp4`,
      `content/wins/${ID}/${FILE}.svg`,
      `updates/${ID}/${FILE}.jpg`,
    ]) {
      expect(PHOTO_KEY.test(key), key).toBe(false);
    }
  });

  it('reads the type from the ending of the key', () => {
    expect(photoTypeOfKey(`content/wins/${ID}/${FILE}.png`)).toBe('image/png');
    expect(photoTypeOfKey(`content/wins/${ID}/${FILE}.svg`)).toBeUndefined();
  });
});
