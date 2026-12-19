import {
  canRemovePhoto,
  choiceAfterRemove,
  hasPhotoChange,
  type PhotoChoice,
  photoShown,
} from '@/lib/photo-choice';

const picked: PhotoChoice = {
  kind: 'set',
  photo: { uri: 'file:///new.jpg', width: 1, height: 1 },
};

describe('photoShown', () => {
  it('shows the kept photo when nothing was chosen', () => {
    expect(photoShown('https://c.test/a.jpg', undefined)).toEqual({
      kind: 'kept',
      url: 'https://c.test/a.jpg',
    });
  });

  it('shows nothing (the logo) when there is no photo at all', () => {
    expect(photoShown(undefined, undefined)).toEqual({ kind: 'none' });
  });

  it('shows the new photo over the kept one', () => {
    expect(photoShown('https://c.test/a.jpg', picked)).toEqual({
      kind: 'picked',
      uri: 'file:///new.jpg',
    });
  });

  it('shows nothing once the kept photo is chosen to go', () => {
    expect(photoShown('https://c.test/a.jpg', { kind: 'remove' })).toEqual({ kind: 'none' });
  });
});

describe('removing', () => {
  it('asks to remove a kept photo, and only forgets a new one when nothing is kept', () => {
    expect(choiceAfterRemove('https://c.test/a.jpg')).toEqual({ kind: 'remove' });
    expect(choiceAfterRemove(undefined)).toBeUndefined();
  });

  it('offers Remove only while a photo shows', () => {
    expect(canRemovePhoto('https://c.test/a.jpg', undefined)).toBe(true);
    expect(canRemovePhoto(undefined, picked)).toBe(true);
    expect(canRemovePhoto(undefined, undefined)).toBe(false);
    expect(canRemovePhoto('https://c.test/a.jpg', { kind: 'remove' })).toBe(false);
  });
});

describe('hasPhotoChange', () => {
  it('is true for any choice', () => {
    expect(hasPhotoChange(undefined)).toBe(false);
    expect(hasPhotoChange(picked)).toBe(true);
    expect(hasPhotoChange({ kind: 'remove' })).toBe(true);
  });
});
