import {
  createContentHorseSchema,
  isUuid,
  updateContentHorseSchema,
} from './content-horses.schemas.js';

describe('The public horse form (content-api.md, section 6)', () => {
  const parse = (value: unknown) => createContentHorseSchema.safeParse(value);

  it('keeps a plain name and clears an empty bred-in to null', () => {
    expect(parse({ name: '  Miss   Yechance ' }).data).toEqual({
      name: 'Miss Yechance',
      bredIn: null,
    });
    expect(parse({ name: 'Étoile', bredIn: null }).data?.bredIn).toBeNull();
    expect(parse({ name: 'Étoile', bredIn: 'IRE' }).data?.bredIn).toBe('IRE');
  });

  it('refuses a name that is empty, too long, not letters, or has hidden characters', () => {
    const bad = [
      '',
      '   ',
      'A'.repeat(31),
      'Star 7',
      'Star<b>',
      '<script>',
      'نجمة',
      'Star\u202Eevil',
      'Star\u200Bname',
      '...',
      'Star×',
    ];
    for (const name of bad) expect(parse({ name }).success, name).toBe(false);
  });

  it('refuses a bred-in outside the list and a made-up empty text', () => {
    expect(parse({ name: 'Star', bredIn: 'XX' }).success).toBe(false);
    expect(parse({ name: 'Star', bredIn: '' }).success).toBe(false);
  });

  it('refuses any key that is not on the form, so nothing is saved by accident', () => {
    for (const extra of [
      { slug: 'made-up' },
      { id: 'x' },
      { version: 9 },
      { hidden: true },
      { photoKey: 'content/horses/x.jpg' },
      { expectedVersion: 1 },
    ])
      expect(parse({ name: 'Star', ...extra }).success).toBe(false);
  });

  it('needs a whole-number version to edit', () => {
    const edit = (expectedVersion: unknown) =>
      updateContentHorseSchema.safeParse({ name: 'Star', expectedVersion })
        .success;
    expect(edit(1)).toBe(true);
    for (const bad of [0, -1, 1.5, '1', null, undefined])
      expect(edit(bad)).toBe(false);
  });

  it('tells a UUID from anything else', () => {
    expect(isUuid('0193a1f2-7d00-7000-8000-00000000a001')).toBe(true);
    expect(isUuid('not-an-id')).toBe(false);
  });
});
