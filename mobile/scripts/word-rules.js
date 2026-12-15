// Checks the words people see in the app for `npm run words:check` (decision 0065).
// Plain JavaScript with no packages, so Node runs it directly and Jest can test it.

const LIMITS = { button: 3, title: 4, label: 6, note: 12, explanation: 16 };
const MAX_SENTENCES = { note: 1, explanation: 2 };
const REPEAT_MIN_WORDS = 4;

// Published facts (race reports, trainer bios) and photo descriptions for screen readers may be longer.
const EXEMPT = [/^wins\./, /^team\.members\./, /alt$/i];
const PLURAL_FORMS = new Set(['zero', 'one', 'two', 'few', 'many', 'other']);
const TITLE_KEYS = new Set(['title', 'heading', 'eyebrow']);
const NOTE_KEY = /(note|intro|subtitle|sub|hint|help|description|footnote)$/i;
const BUTTON_KEYS = new Set([
  'add',
  'apply',
  'back',
  'cancel',
  'change',
  'clear',
  'close',
  'confirm',
  'continue',
  'delete',
  'done',
  'edit',
  'hide',
  'invite',
  'new',
  'next',
  'ok',
  'open',
  'remove',
  'resend',
  'reset',
  'restore',
  'retry',
  'save',
  'seeAll',
  'send',
  'share',
  'show',
  'signOut',
  'skip',
  'submit',
  'undo',
]);

// Words that make copy sound like an advert or a machine, never like Al Leith Racing.
const FILLER = [
  /\bseamless(ly)?\b/i,
  /\beffortless(ly)?\b/i,
  /\belevate[sd]?\b/i,
  /\bunlock the\b/i,
  /\bunleash/i,
  /\bwelcome to\b/i,
  /\bplease note\b/i,
  /\bnote that\b/i,
  /\bsimply\b/i,
  /\bjourney\b/i,
  /\bembark/i,
  /\bdive into\b/i,
  /\bworld-class\b/i,
  /\bcutting-edge\b/i,
  /\bstate-of-the-art\b/i,
  /\bnext level\b/i,
  /\bgame-?changer\b/i,
];
const MARKS = [
  { pattern: /!/, problem: 'has an exclamation mark' },
  { pattern: /—/, problem: 'has a long dash: use a full stop or a comma' },
  { pattern: /\p{Extended_Pictographic}/u, problem: 'has an emoji' },
];

/** Turns the nested words file into [key, text] pairs such as ['signIn.submit', 'Sign in']. */
function flatten(messages, prefix = '') {
  return Object.entries(messages).flatMap(([name, value]) => {
    const key = prefix ? `${prefix}.${name}` : name;
    if (typeof value === 'string') return [[key, value]];
    return value && typeof value === 'object' ? flatten(value, key) : [];
  });
}

/** Counts words; a {placeholder} is one word and a lone mark such as · is none. */
function countWords(text) {
  return text
    .replace(/\{[^}]*\}/g, 'x')
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}

/** Counts sentences by their ending mark, ignoring dots inside numbers and short forms. */
function countSentences(text) {
  const prose = text.replace(/\b(e\.g|i\.e|etc)\./gi, 'abbr');
  const ends = prose.match(/[^\s.!?…][.!?…]+["”’)\]]*(?=\s|$)/g) ?? [];
  const tail = prose.split(/[.!?…]+["”’)\]]*(?=\s|$)/).pop() ?? '';
  return ends.length + (/[\p{L}\p{N}]/u.test(tail) ? 1 : 0);
}

function lastPart(key) {
  return key.slice(key.lastIndexOf('.') + 1);
}

/** Says what kind of words a text is, from its key name and its last mark. */
function kindOf(key, text) {
  const last = lastPart(key);
  if (TITLE_KEYS.has(last)) return 'title';
  if (NOTE_KEY.test(last)) return 'note';
  if (/[.!?…]["”’)\]]*$/.test(text.trim())) return 'explanation';
  return BUTTON_KEYS.has(last) ? 'button' : 'label';
}

function isExempt(key) {
  return EXEMPT.some((pattern) => pattern.test(key));
}

function lengthProblems(key, text) {
  const kind = kindOf(key, text);
  const problems = [];
  const words = countWords(text);
  if (words > LIMITS[kind]) problems.push(`${kind}: ${words} words (at most ${LIMITS[kind]})`);
  const sentences = countSentences(text);
  if (sentences > (MAX_SENTENCES[kind] ?? 1))
    problems.push(`${kind}: ${sentences} sentences (at most ${MAX_SENTENCES[kind] ?? 1})`);
  return problems;
}

function styleProblems(text, language) {
  const marks = MARKS.filter(({ pattern }) => pattern.test(text)).map(({ problem }) => problem);
  if (language !== 'en') return marks;
  return [
    ...marks,
    ...FILLER.filter((word) => word.test(text)).map(
      (word) => `has filler "${text.match(word)[0]}"`,
    ),
  ];
}

/** Finds the same sentence under two keys, so each thing is written once and shared. */
function repeats(pairs) {
  const byText = new Map();
  for (const [key, text] of pairs) {
    if (PLURAL_FORMS.has(lastPart(key)) || countWords(text) < REPEAT_MIN_WORDS) continue;
    const same = text.trim().replace(/\s+/g, ' ').toLowerCase();
    byText.set(same, [...(byText.get(same) ?? []), key]);
  }
  return [...byText.values()]
    .filter((keys) => keys.length > 1)
    .flatMap((keys) =>
      keys.map((key) => ({
        key,
        problem: `same words as ${keys.filter((k) => k !== key).join(', ')}`,
      })),
    );
}

/** Lists every rule broken, as { key, problem }, for the English and Arabic words files. */
function findProblems(english, arabic = {}) {
  const shown = flatten(english).filter(([key]) => !isExempt(key));
  const shownArabic = flatten(arabic).filter(([key]) => !isExempt(key));
  return [
    ...shown.flatMap(([key, text]) =>
      [...lengthProblems(key, text), ...styleProblems(text, 'en')].map((problem) => ({
        key,
        problem,
      })),
    ),
    ...shownArabic.flatMap(([key, text]) =>
      styleProblems(text, 'ar').map((problem) => ({ key, problem: `Arabic ${problem}` })),
    ),
    ...repeats(shown),
  ];
}

module.exports = {
  LIMITS,
  MAX_SENTENCES,
  countSentences,
  countWords,
  findProblems,
  flatten,
  kindOf,
};
