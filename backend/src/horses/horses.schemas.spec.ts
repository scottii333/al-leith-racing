import type { Member } from '../auth/member.js';
import { uaeYear } from '../common/uae-date.js';
import {
  createHorseSchema,
  HORSE_BREEDS,
  horseLink,
  horseSlug,
} from './horses.schemas.js';

describe('createHorseSchema (R9)', () => {
  it('tidies spaces and keeps accents', () => {
    expect(createHorseSchema.parse({ name: "  Étoile   D'Or " }).name).toBe(
      "Étoile D'Or",
    );
  });

  it('refuses numbers, markup, an empty name and more than 30 letters', () => {
    for (const name of ['Horse 7', 'Star<script>', '   ', 'A'.repeat(31)]) {
      expect(createHorseSchema.safeParse({ name }).success).toBe(false);
    }
  });

  it('refuses the multiplication and division signs, which sit inside the accented range', () => {
    for (const name of ['Star \u00d7 Moon', 'Star \u00f7 Moon']) {
      expect(createHorseSchema.safeParse({ name }).success).toBe(false);
    }
    expect(createHorseSchema.safeParse({ name: '\u00d8ystein' }).success).toBe(
      true,
    );
  });

  it('refuses control and text-direction characters in colour, sire and dam', () => {
    for (const bad of ['Bay\u0000', 'Ba\u202ey', 'Bay\nBrown']) {
      for (const field of ['colour', 'sire', 'dam']) {
        expect(
          createHorseSchema.safeParse({ name: 'Star', [field]: bad }).success,
        ).toBe(false);
      }
    }
  });

  it('accepts a year foaled only within the last 25 years', () => {
    const year = uaeYear();
    expect(
      createHorseSchema.safeParse({ name: 'Star', foaledYear: year }).success,
    ).toBe(true);
    expect(
      createHorseSchema.safeParse({ name: 'Star', foaledYear: year - 26 })
        .success,
    ).toBe(false);
    expect(
      createHorseSchema.safeParse({ name: 'Star', foaledYear: year + 1 })
        .success,
    ).toBe(false);
  });
});

describe('horse details (decision 0087)', () => {
  const parse = (extra: Record<string, unknown>) =>
    createHorseSchema.safeParse({ name: 'Star', ...extra });

  it('keeps the breed list as agreed', () => {
    expect(HORSE_BREEDS).toEqual([
      'Thoroughbred',
      'Arabian',
      'Quarter Horse',
      'Other',
    ]);
    for (const breed of HORSE_BREEDS)
      expect(parse({ breed }).success).toBe(true);
    for (const breed of ['Pony', 'arabian', ''])
      expect(parse({ breed }).success).toBe(false);
  });

  it('trims colour, sire and dam and accepts null or nothing', () => {
    const parsed = createHorseSchema.parse({
      name: 'Star',
      colour: '  Bay ',
      sire: ' Sire',
      dam: null,
    });
    expect(parsed).toMatchObject({ colour: 'Bay', sire: 'Sire', dam: null });
    expect(parse({}).success).toBe(true);
  });

  it('refuses blank text and text over 40 (colour) or 80 (sire, dam)', () => {
    expect(parse({ colour: '   ' }).success).toBe(false);
    expect(parse({ colour: 'x'.repeat(40) }).success).toBe(true);
    expect(parse({ colour: 'x'.repeat(41) }).success).toBe(false);
    for (const field of ['sire', 'dam']) {
      expect(parse({ [field]: 'x'.repeat(80) }).success).toBe(true);
      expect(parse({ [field]: 'x'.repeat(81) }).success).toBe(false);
      expect(parse({ [field]: '' }).success).toBe(false);
    }
  });
});

describe('horseSlug', () => {
  it('makes the same link as the app', () => {
    expect(horseSlug('Miss Yechance')).toBe('miss-yechance');
    expect(horseSlug("Étoile D'Or")).toBe('etoile-d-or');
    expect(horseSlug('Zoé')).toBe('zoe');
  });
});

describe('horseLink (R38)', () => {
  const trainer = (isReview: boolean): Member => ({
    id: 't1',
    fullName: 'Tara Trainer',
    role: 'trainer',
    isReview,
  });

  it('gives a review account an ending no member’s horse can have', () => {
    expect(horseLink(trainer(false), 'Miss Yechance')).toBe('miss-yechance');
    expect(horseLink(trainer(true), 'Miss Yechance')).toBe('miss-yechance-r1');
    expect(
      createHorseSchema.safeParse({ name: 'Miss Yechance R1' }).success,
    ).toBe(false);
  });
});
