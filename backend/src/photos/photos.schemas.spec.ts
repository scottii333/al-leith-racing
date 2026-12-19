import { attachPhotoSchema, photoUploadSchema } from './photos.schemas.js';

const ID = '3f2b8c1e-5a47-4d6e-9b0a-1c2d3e4f5a6b';
const FILE = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';

describe('photoUploadSchema', () => {
  it('takes a JPEG, PNG or HEIC of up to 10 MB', () => {
    for (const contentType of ['image/jpeg', 'image/png', 'image/heic'])
      expect(
        photoUploadSchema.safeParse({ contentType, bytes: 10 * 1024 * 1024 })
          .success,
      ).toBe(true);
  });

  it('refuses a video, another type, nothing, a fraction and more than 10 MB', () => {
    for (const body of [
      { contentType: 'video/mp4', bytes: 1000 },
      { contentType: 'image/gif', bytes: 1000 },
      { contentType: 'image/jpeg', bytes: 0 },
      { contentType: 'image/jpeg', bytes: 1.5 },
      { contentType: 'image/jpeg', bytes: 10 * 1024 * 1024 + 1 },
      { contentType: 'image/jpeg' },
      null,
    ])
      expect(photoUploadSchema.safeParse(body).success).toBe(false);
  });
});

describe('attachPhotoSchema', () => {
  it('takes only a key shaped like the ones we make', () => {
    for (const folder of ['horses', 'profiles'])
      expect(
        attachPhotoSchema.safeParse({ key: `${folder}/${ID}/${FILE}.heic` })
          .success,
      ).toBe(true);
  });

  it('refuses other folders, other endings, a path trick and no key', () => {
    for (const key of [
      `updates/${ID}/${FILE}.jpg`,
      `horses/${ID}/${FILE}.mp4`,
      `horses/${ID}/../${ID}/${FILE}.jpg`,
      `horses/${ID}/${FILE}.jpg?x=1`,
      'horses/a/b.jpg',
      '',
      undefined,
      42,
    ])
      expect(attachPhotoSchema.safeParse({ key }).success).toBe(false);
  });
});
