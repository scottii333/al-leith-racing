import { BLANK_FORM, formOf, type TrainerForm } from './trainer-form';
import { checkTrainerForm, isValid } from './trainer-input';

const GOOD: TrainerForm = {
  ...BLANK_FORM,
  fullName: 'Karl Burke',
  fullNameAr: 'كارل بيرك',
  country: 'uk',
};
const check = (patch: Partial<TrainerForm>, hasPhoto = false) =>
  checkTrainerForm({ ...GOOD, ...patch }, hasPhoto);

describe('checkTrainerForm', () => {
  it('accepts the least a trainer needs, and a full one', () => {
    expect(isValid(check({}))).toBe(true);
    expect(
      isValid(
        check({
          knownFor: 'Miss Yechance',
          bioEn: 'Trains Miss Yechance.',
          bioAr: 'يدرب ميس يتشانس.',
          photoAltEn: 'Karl Burke in a flat cap',
          photoAltAr: 'كارل بيرك بقبعة',
        }),
      ),
    ).toBe(true);
  });

  it('asks for the names, and for a country', () => {
    expect(check({ fullName: ' ' }).fullName).toBe('admin.errors.nameMissing');
    expect(check({ fullNameAr: '' }).fullNameAr).toBe('admin.errors.nameMissing');
    expect(check({ country: undefined }).country).toBe('adminContent.trainers.errors.country');
  });

  it('refuses initials, other scripts and marks in a name, as our server does', () => {
    expect(check({ fullName: 'K Burke' }).fullName).toBe('admin.errors.nameInitials');
    expect(check({ fullName: 'كارل بيرك' }).fullName).toBe(
      'adminContent.trainers.errors.nameEnglish',
    );
    expect(check({ fullNameAr: 'Karl Burke' }).fullNameAr).toBe(
      'adminContent.trainers.errors.nameArabic',
    );
    expect(check({ fullName: 'Karl <b>Burke' }).fullName).toBe(
      'adminContent.trainers.errors.characters',
    );
    expect(check({ fullName: 'x'.repeat(81) }).fullName).toBe('admin.errors.nameLong');
  });

  it('keeps known for to a horse name of at most 30 letters', () => {
    expect(check({ knownFor: 'Miss Yechance 2' }).knownFor).toBe(
      'adminContent.trainers.errors.knownLetters',
    );
    expect(check({ knownFor: 'A'.repeat(31) }).knownFor).toBe(
      'adminContent.trainers.errors.tooLong',
    );
    expect(check({ knownFor: 'Al Leith Glory' }).knownFor).toBeUndefined();
  });

  it('wants a bio in both languages or neither, each in its own letters', () => {
    expect(check({ bioEn: 'Trains horses.' }).bioAr).toBe('adminContent.trainers.errors.both');
    expect(check({ bioAr: 'يدرب الخيول.' }).bioEn).toBe('adminContent.trainers.errors.both');
    expect(check({ bioEn: 'يدرب', bioAr: 'يدرب' }).bioEn).toBe(
      'adminContent.trainers.errors.letters',
    );
    expect(check({ bioEn: 'Trains.', bioAr: 'Trains.' }).bioAr).toBe(
      'adminContent.trainers.errors.letters',
    );
    expect(check({ bioEn: 'a'.repeat(241), bioAr: 'ب' }).bioEn).toBe(
      'adminContent.trainers.errors.tooLong',
    );
  });

  it('counts a letter with its mark as one when measuring length', () => {
    const bio = 'é'.repeat(120).normalize('NFD');
    expect(check({ bioEn: bio, bioAr: 'ب' }).bioEn).toBeUndefined();
  });

  it('wants the photo description whenever a photo is kept', () => {
    expect(check({}, true).photoAltEn).toBe('adminContent.trainers.errors.photoText');
    expect(check({}, true).photoAltAr).toBe('adminContent.trainers.errors.photoText');
    expect(check({ photoAltEn: 'A photo' }, true).photoAltAr).toBe(
      'adminContent.trainers.errors.both',
    );
    expect(isValid(check({}, false))).toBe(true);
  });

  it('refuses markup and hidden marks in a bio', () => {
    expect(check({ bioEn: 'a<b', bioAr: 'ب' }).bioEn).toBe(
      'adminContent.trainers.errors.characters',
    );
    expect(check({ bioEn: 'a', bioAr: 'ب\u202E' }).bioAr).toBe(
      'adminContent.trainers.errors.characters',
    );
  });

  it('is happy with a trainer exactly as our server holds it', () => {
    const form = formOf({
      id: 'a',
      fullName: 'Karl Burke',
      fullNameAr: 'كارل بيرك',
      country: 'uk',
      horseIds: [],
      hidden: false,
      version: 1,
    });
    expect(isValid(checkTrainerForm(form, false))).toBe(true);
  });
});
