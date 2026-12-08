import { uaeYear } from '../common/uae-date.js';
import { createHorseSchema, horseSlug } from './horses.schemas.js';

describe('createHorseSchema (R9)', () => {
  it('tidies spaces and keeps accents', () => {
    expect(createHorseSchema.parse({ name: "  Étoile   D'Or " }).name).toBe(
      "Étoile D'Or",
    );
  });

  it('refuses numbers, markup, an empty name, more than 30 letters and a name with no plain letter', () => {
    for (const name of [
      'Horse 7',
      'Star<script>',
      '   ',
      'A'.repeat(31),
      'Éé',
    ]) {
      expect(createHorseSchema.safeParse({ name }).success).toBe(false);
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

describe('horseSlug', () => {
  it('makes the same link as the app', () => {
    expect(horseSlug('Miss Yechance')).toBe('miss-yechance');
    expect(horseSlug("Étoile D'Or")).toBe('toile-d-or');
  });
});
