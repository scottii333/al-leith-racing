import {
  BREED_CHOICES,
  checkHorse,
  COLOUR_MAX,
  foaledRange,
  isBredIn,
  isHorseBreed,
  NAME_MAX,
  PARENT_MAX,
  tidyText,
} from './horse-input';
import { SNAPSHOT } from '@/lib/content/snapshot';

import type { StableHorse } from './stable-horses';

const existing: StableHorse[] = SNAPSHOT.horses.map((horse) => ({
  key: horse.slug,
  name: horse.name,
  trainers: [],
  details: {},
  wins: [],
}));

describe('checkHorse', () => {
  it('makes a horse from a clean name', () => {
    const result = checkHorse(
      { name: '  New   Star ', bredIn: 'GB', sex: 'colt', foaled: '2023' },
      existing,
      2026,
    );
    expect(result).toEqual({
      ok: true,
      horse: { name: 'New Star', bredIn: 'GB', sex: 'colt', foaled: 2023 },
    });
  });

  it('needs a name of letters only, within the limit', () => {
    for (const name of [
      '',
      '   ',
      'Star<script>',
      'x'.repeat(NAME_MAX + 1),
      '123',
      'Star \u00D7 Moon',
      'Star \u00F7 Moon',
    ]) {
      expect(checkHorse({ name }, existing, 2026)).toEqual({
        ok: false,
        problems: ['name'],
      });
    }
  });

  it('takes the registered name in Latin letters, with accents and the marks horse names use', () => {
    expect(checkHorse({ name: "N. Au D'ssus-Éclair" }, existing, 2026).ok).toBe(true);
    expect(checkHorse({ name: 'عز الليث' }, existing, 2026)).toEqual({
      ok: false,
      problems: ['name'],
    });
  });

  it('refuses a horse already in the stable', () => {
    expect(checkHorse({ name: 'miss yechance' }, existing, 2026)).toEqual({
      ok: false,
      problems: ['duplicate'],
    });
  });

  it('compares the name with the horses it is given, by their link key', () => {
    const own = [{ key: 'new-star' }];
    expect(checkHorse({ name: 'new  STAR' }, own, 2026)).toEqual({
      ok: false,
      problems: ['duplicate'],
    });
    expect(checkHorse({ name: 'Other Star' }, own, 2026).ok).toBe(true);
  });

  it('checks the year foaled', () => {
    for (const foaled of ['2027', '1990', '20x3']) {
      expect(checkHorse({ name: 'New Star', foaled }, existing, 2026)).toEqual({
        ok: false,
        problems: ['foaled'],
      });
    }
  });

  it('keeps the name of a horse that must keep it, whatever the other boxes say', () => {
    expect(checkHorse({ name: 'Sample Star', foaled: '2023' }, [], 2026, 'Sample Star').ok).toBe(
      true,
    );
    expect(checkHorse({ name: 'Sample  Star ' }, [], 2026, 'Sample Star').ok).toBe(true);
    for (const name of ['Sample star', 'Other Star']) {
      expect(checkHorse({ name }, [], 2026, 'Sample Star')).toEqual({
        ok: false,
        problems: ['wins'],
      });
    }
  });
});

describe('breed, colour, sire and dam', () => {
  it('offers the four breeds our server knows, and tells them from other words', () => {
    expect(BREED_CHOICES).toEqual(['Thoroughbred', 'Arabian', 'Quarter Horse', 'Other']);
    expect(isHorseBreed('Quarter Horse')).toBe(true);
    expect(isHorseBreed('quarter horse')).toBe(false);
    expect(isHorseBreed('Unicorn')).toBe(false);
  });

  it('tidies a free-text box, and a blank box is nothing', () => {
    expect(tidyText('  Dark   bay ')).toBe('Dark bay');
    expect(tidyText('   ')).toBeUndefined();
    expect(tidyText('')).toBeUndefined();
    expect(tidyText(undefined)).toBeUndefined();
  });

  it('keeps the four new boxes, tidied, on the checked horse', () => {
    const result = checkHorse(
      { name: 'New Star', breed: 'Arabian', colour: ' Dark  bay ', sire: 'Dubawi', dam: 'Zarkava' },
      [],
      2026,
    );
    expect(result).toMatchObject({
      ok: true,
      horse: { breed: 'Arabian', colour: 'Dark bay', sire: 'Dubawi', dam: 'Zarkava' },
    });
  });

  it('leaves a blank colour, sire or dam out, never an empty text', () => {
    const result = checkHorse({ name: 'New Star', colour: '  ', sire: '', dam: ' ' }, [], 2026);
    expect(result).toMatchObject({
      ok: true,
      horse: { colour: undefined, sire: undefined, dam: undefined },
    });
  });

  it('accepts a colour, sire and dam exactly at their limits and refuses one letter more', () => {
    const atLimit = {
      name: 'New Star',
      colour: 'c'.repeat(COLOUR_MAX),
      sire: 's'.repeat(PARENT_MAX),
      dam: 'd'.repeat(PARENT_MAX),
    };
    expect(checkHorse(atLimit, [], 2026).ok).toBe(true);
    expect(
      checkHorse(
        {
          name: 'New Star',
          colour: 'c'.repeat(COLOUR_MAX + 1),
          sire: 's'.repeat(PARENT_MAX + 1),
          dam: 'd'.repeat(PARENT_MAX + 1),
        },
        [],
        2026,
      ),
    ).toEqual({ ok: false, problems: ['colour', 'sire', 'dam'] });
  });
});

describe('the year wheel and the country menu', () => {
  it('offers the same years the check allows', () => {
    const { minYear, maxYear } = foaledRange(2026);
    expect(maxYear).toBe(2026);
    expect(checkHorse({ name: 'New Star', foaled: String(minYear) }, [], 2026).ok).toBe(true);
    expect(checkHorse({ name: 'New Star', foaled: String(minYear - 1) }, [], 2026).ok).toBe(false);
  });

  it('knows the countries of the menu', () => {
    expect(isBredIn('GB')).toBe(true);
    expect(isBredIn('XX')).toBe(false);
  });
});
