// Characters that draw nothing or change how text reads, so two different texts could look the same
// or a name could hide a letter. Always refused: soft hyphen, combining grapheme joiner, Hangul and Khmer fillers,
// Mongolian selectors, zero-width space, line and paragraph separators, direction overrides and isolates,
// word joiner and the invisible maths characters, braille blank, byte order mark, annotation marks, plain variation selectors.
const ALWAYS_HIDDEN =
  /[\u00AD\u034F\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B\u2028\u2029\u202A-\u202E\u2060-\u206F\u2800\u3164\uFEFF\uFFA0\uFFF9-\uFFFC\uFE00-\uFE0D\u{E0100}-\u{E01EF}]/u;

// These have a real use, so each is allowed only where it does its job and refused anywhere else.
const SOMETIMES_HIDDEN =
  /[\u200C-\u200F\u061C\uFE0E\uFE0F\u{E0000}-\u{E007F}]/u;

// Arabic and Persian words need the joiners between their letters to hold the right shape.
const ARABIC_JOINER =
  /(?<=(?!\u061C)\p{Script=Arabic}\p{M}*)[\u200C\u200D](?=(?!\u061C)\p{Script=Arabic})/gu;
// One emoji made of several (a family, a rainbow flag) is held together by a joiner.
const EMOJI_JOINER =
  /(?<=[\p{Extended_Pictographic}\uFE0E\uFE0F\u{1F3FB}-\u{1F3FF}])\u200D(?=\p{Extended_Pictographic})/gu;
// The selector that asks for the picture form of a symbol (a heart), and the keycap digit.
const EMOJI_SELECTOR = /(?<=\p{Extended_Pictographic})[\uFE0E\uFE0F]/gu;
const KEYCAP_SELECTOR = /(?<=[0-9#*])\uFE0F(?=\u20E3)/gu;
// The flag of England, Scotland or Wales is a black flag followed by hidden tag letters.
const SUBDIVISION_FLAG = /\u{1F3F4}[\u{E0020}-\u{E007E}]+\u{E007F}/gu;
// Direction marks only help when Arabic is mixed with other writing.
const DIRECTION_MARK = /[\u200E\u200F\u061C]/gu;
// The Arabic letter mark itself belongs to the Arabic script, so it must not count as a letter.
const ARABIC_LETTER = /(?!\u061C)\p{Script=Arabic}/u;

export function hasHiddenCharacters(text: string): boolean {
  if (ALWAYS_HIDDEN.test(text)) return true;
  let rest = text
    .replace(SUBDIVISION_FLAG, '')
    .replace(ARABIC_JOINER, '')
    .replace(EMOJI_SELECTOR, '')
    .replace(KEYCAP_SELECTOR, '')
    .replace(EMOJI_JOINER, '');
  if (ARABIC_LETTER.test(rest)) rest = rest.replace(DIRECTION_MARK, '');
  return SOMETIMES_HIDDEN.test(rest);
}
