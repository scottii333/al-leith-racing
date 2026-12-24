import { contentTypeOfKey, MEDIA_TYPES } from './media-types.js';

describe('media types', () => {
  it('reads the type from the ending of the key', () => {
    for (const [type, { ext }] of Object.entries(MEDIA_TYPES))
      expect(contentTypeOfKey(`updates/a/b.${ext}`)).toBe(type);
    expect(contentTypeOfKey('updates/a/b.gif')).toBeUndefined();
  });

  it('allows larger videos than photos', () => {
    expect(MEDIA_TYPES['video/mp4'].maxBytes).toBeGreaterThan(
      MEDIA_TYPES['image/jpeg'].maxBytes,
    );
  });
});
