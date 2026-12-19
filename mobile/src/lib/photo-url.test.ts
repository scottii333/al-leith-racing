import { photoCacheKey, photoLink, photoToShow, samePhoto } from '@/lib/photo-url';

describe('photoLink', () => {
  it('keeps a secure link and drops anything else', () => {
    expect(photoLink('https://cdn.example.com/a.jpg?sig=1')).toBe(
      'https://cdn.example.com/a.jpg?sig=1',
    );
    expect(photoLink('http://cdn.example.com/a.jpg')).toBeUndefined();
    expect(photoLink('file:///private/a.jpg')).toBeUndefined();
    expect(photoLink('')).toBeUndefined();
    expect(photoLink(null)).toBeUndefined();
    expect(photoLink(7)).toBeUndefined();
  });
});

describe('photoCacheKey', () => {
  it('ignores the signature, so each new link finds the saved picture', () => {
    const first = 'https://cdn.example.com/horses/h1/photo-1.jpg?X-Amz-Signature=aaa';
    const second = 'https://cdn.example.com/horses/h1/photo-1.jpg?X-Amz-Signature=bbb';
    expect(photoCacheKey(first)).toBe(photoCacheKey(second));
    expect(photoCacheKey(first)).toBe('https://cdn.example.com/horses/h1/photo-1.jpg');
  });

  it('is different for a replaced photo, which has a new file name', () => {
    expect(photoCacheKey('https://cdn.example.com/horses/h1/photo-2.jpg?s=1')).not.toBe(
      photoCacheKey('https://cdn.example.com/horses/h1/photo-1.jpg?s=1'),
    );
  });
});

describe('samePhoto', () => {
  it('compares pictures, and says no when one is missing', () => {
    expect(samePhoto('https://a.test/p.jpg?s=1', 'https://a.test/p.jpg?s=2')).toBe(true);
    expect(samePhoto('https://a.test/p.jpg', 'https://a.test/q.jpg')).toBe(false);
    expect(samePhoto(undefined, undefined)).toBe(false);
  });
});

describe('photoToShow', () => {
  const link = 'https://cdn.example.com/people/u1/p1.jpg?sig=1';

  it('shows a photo that has not failed', () => {
    expect(photoToShow(link, undefined)).toBe(link);
  });

  it('shows nothing when there is no photo, so the logo stays', () => {
    expect(photoToShow(undefined, undefined)).toBeUndefined();
  });

  it('shows nothing after that picture failed, even under a new signature', () => {
    const failed = photoCacheKey(link);
    expect(photoToShow(link, failed)).toBeUndefined();
    expect(photoToShow('https://cdn.example.com/people/u1/p1.jpg?sig=2', failed)).toBeUndefined();
  });

  it('tries again for a replaced photo', () => {
    const failed = photoCacheKey(link);
    const replaced = 'https://cdn.example.com/people/u1/p2.jpg?sig=1';
    expect(photoToShow(replaced, failed)).toBe(replaced);
  });
});
