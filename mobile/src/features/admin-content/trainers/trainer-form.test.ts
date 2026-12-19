import type { ContentTrainer } from '@/lib/api/admin-content-trainers';

import {
  BLANK_FORM,
  fieldsChanged,
  fieldsOf,
  formOf,
  horsesChanged,
  isDirty,
  oneLine,
  tidy,
} from './trainer-form';

const TRAINER: ContentTrainer = {
  id: 'a',
  fullName: 'Karl Burke',
  fullNameAr: 'كارل بيرك',
  country: 'uk',
  knownFor: 'Miss Yechance',
  horseIds: ['h1', 'h2'],
  hidden: false,
  version: 3,
};

describe('formOf and fieldsOf', () => {
  it('fills the boxes from a trainer, an empty one as empty text', () => {
    expect(formOf(TRAINER)).toMatchObject({ bioEn: '', photoAltAr: '', horseIds: ['h1', 'h2'] });
  });

  it('gives the boxes as saved: trimmed, and left out when empty', () => {
    const form = { ...formOf(TRAINER), fullName: '  Karl   Burke ', knownFor: '   ' };
    expect(fieldsOf(form)).toEqual({
      fullName: 'Karl Burke',
      fullNameAr: 'كارل بيرك',
      country: 'uk',
      knownFor: undefined,
      bioEn: undefined,
      bioAr: undefined,
      photoAltEn: undefined,
      photoAltAr: undefined,
    });
  });

  it('gives nothing until the country is chosen', () => {
    expect(fieldsOf(BLANK_FORM)).toBeUndefined();
  });
});

describe('what is changed', () => {
  const saved = formOf(TRAINER);

  it('ignores spaces that would not be saved', () => {
    expect(fieldsChanged({ ...saved, fullName: ' Karl  Burke ' }, saved)).toBe(false);
    expect(isDirty({ ...saved, knownFor: 'Miss Yechance ' }, saved)).toBe(false);
  });

  it('sees a changed box, a changed country and a cleared box', () => {
    expect(fieldsChanged({ ...saved, fullName: 'Karl Burk' }, saved)).toBe(true);
    expect(fieldsChanged({ ...saved, country: 'uae' }, saved)).toBe(true);
    expect(fieldsChanged({ ...saved, knownFor: '' }, saved)).toBe(true);
  });

  it('sees the horses, and their order', () => {
    expect(horsesChanged({ ...saved, horseIds: ['h2', 'h1'] }, saved)).toBe(true);
    expect(horsesChanged({ ...saved, horseIds: ['h1'] }, saved)).toBe(true);
    expect(horsesChanged(saved, saved)).toBe(false);
  });

  it('is dirty for horses alone, and a blank new form is not dirty', () => {
    expect(isDirty({ ...saved, horseIds: [] }, saved)).toBe(true);
    expect(isDirty(BLANK_FORM, BLANK_FORM)).toBe(false);
    expect(isDirty({ ...BLANK_FORM, horseIds: ['h1'] }, BLANK_FORM)).toBe(true);
  });
});

describe('text helpers', () => {
  it('tidies spaces', () => {
    expect(tidy('  a \n  b  ')).toBe('a b');
  });

  it('turns a pasted new line into a space', () => {
    expect(oneLine('one\ntwo\r\n three')).toBe('one two three');
  });
});
