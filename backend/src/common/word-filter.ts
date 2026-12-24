import { BLOCKED_WORDS, ORDINARY_WORDS } from './blocked-words.js';

// Accents, tashkeel, characters that draw nothing, and the tatweel that only stretches a word.
const DECORATION = /[\p{M}\p{Default_Ignorable_Code_Point}\u0640]/gu;
const NOT_A_LETTER = /[^\p{L}]+/u;

const STAND_INS: Record<string, string> = {
  '@': 'a',
  '1': 'i',
  '0': 'o',
  $: 's',
};
// People and keyboards write these Arabic letters either way, so both ways count as one letter.
const SAME_LETTERS: Record<string, string> = {
  ٱ: 'ا',
  ى: 'ي',
  ی: 'ي',
  ة: 'ه',
  ک: 'ك',
};

// NFKD splits a letter from its marks (which also makes أ إ آ a plain alef) and turns look-alike fonts into plain letters.
const simplify = (text: string) =>
  text
    .normalize('NFKD')
    .replace(DECORATION, '')
    .toLowerCase()
    .replace(/[ٱىیةک]/gu, (letter) => SAME_LETTERS[letter]!);

// Each letter may be repeated but never dropped: a stretched word is caught, while Niger stays an ordinary name.
const stretchable = (word: string) =>
  word.replace(
    /(.)\1*/gu,
    (run, letter: string) => `${letter}{${run.length},}`,
  );

// Arabic joins "and", "the" and "O" to the word that follows, so the word is looked for with each of them in front.
const BLOCKED = new RegExp(
  `^(?:و|ال|وال|يا|يال)?(?:${BLOCKED_WORDS.map(simplify).map(stretchable).join('|')})$`,
  'u',
);
const ORDINARY = new Set(ORDINARY_WORDS.map(simplify));

// Whole words only, so Scunthorpe and Sussex pass (decision 0116).
export function hasBlockedWord(text: string): boolean {
  const plain = simplify(text);
  // Read twice, because a 1 or an @ may stand for a letter or only touch the word.
  const withLetters = plain.replace(/[@10$]/g, (sign) => STAND_INS[sign]!);
  return `${plain} ${withLetters}`
    .split(NOT_A_LETTER)
    .some((word) => BLOCKED.test(word) && !ORDINARY.has(word));
}
