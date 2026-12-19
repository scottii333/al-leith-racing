import { readHorse, readTrainer } from '@/lib/content/read-people';
import { horse, trainer } from '@/lib/content/test-answer';

describe('readTrainer', () => {
  it('reads a trainer', () => {
    expect(readTrainer(trainer)).toMatchObject({
      slug: 'karl-burke',
      country: 'uk',
      position: 1,
      photoUrl: trainer.photoUrl,
      bioEn: 'Trains Miss Yechance.',
    });
  });

  it('turns empty words into nothing and drops half a pair', () => {
    const read = readTrainer({
      ...trainer,
      knownFor: null,
      bioAr: null,
      photoAltEn: null,
      photoAltAr: null,
    });
    expect(read?.knownFor).toBeUndefined();
    expect(read?.bioEn).toBeUndefined();
    expect(read?.bioAr).toBeUndefined();
    expect(read?.photoAltEn).toBeUndefined();
  });

  it('keeps a photo link only when it is secure', () => {
    expect(readTrainer({ ...trainer, photoUrl: 'http://media.example/a.jpg' })?.photoUrl).toBe(
      undefined,
    );
    expect(readTrainer({ ...trainer, photoUrl: 'javascript:alert(1)' })?.photoUrl).toBe(undefined);
  });

  it.each([
    ['an unknown country', { country: 'morocco' }],
    ['a made-up slug', { slug: 'Karl Burke/../x' }],
    ['a slug with capitals', { slug: 'Karl-Burke' }],
    ['an id that is not one', { id: 'burke' }],
    ['no name', { fullName: '  ' }],
    ['no Arabic name', { fullNameAr: undefined }],
    ['a position of zero', { position: 0 }],
    ['a position with a fraction', { position: 1.5 }],
  ])('drops a trainer with %s', (_why, change) => {
    expect(readTrainer({ ...trainer, ...change })).toBeUndefined();
  });

  it('drops a value that is not an object', () => {
    expect(readTrainer('Karl Burke')).toBeUndefined();
    expect(readTrainer(null)).toBeUndefined();
    expect(readTrainer([trainer])).toBeUndefined();
  });
});

describe('readHorse', () => {
  it('reads a horse and leaves an unknown "bred in" code empty', () => {
    expect(readHorse(horse)).toEqual(horse);
    expect(readHorse({ ...horse, bredIn: 'MARS' })?.bredIn).toBeUndefined();
    expect(readHorse({ ...horse, bredIn: null })?.bredIn).toBeUndefined();
  });

  it('drops a horse with no name or a bad address', () => {
    expect(readHorse({ ...horse, name: '' })).toBeUndefined();
    expect(readHorse({ ...horse, slug: 'a b' })).toBeUndefined();
  });
});
