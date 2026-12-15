// Checks the words people see in the app for `npm run words:check` (decision 0065).
// Plain JavaScript with no packages, so Node runs it directly and Jest can test it.

const LIMITS = { button: 3, title: 4, label: 6, note: 12, explanation: 16 };
const MAX_SENTENCES = { button: 1, title: 1, label: 1, note: 1, explanation: 2 };
const REPEAT_MIN_WORDS = 4;

// Published facts, the share-sheet text and photo descriptions for screen readers may be longer and may repeat facts.
const LONG_ALLOWED = [/^wins\./, /^team\.members\./, /shareText$/, /alt$/i];
const PLURAL_FORMS = new Set(['zero', 'one', 'two', 'few', 'many', 'other']);
const TITLE_KEYS = new Set(['title', 'heading', 'eyebrow']);
const NOTE_KEY = /(note|intro|subtitle|sub|hint|help|description|footnote)$/i;
// A key that starts with an action word is a button: save, sendAll, viewComments, buttonAndroid; `new` only on its own.
const BUTTON_KEY =
  /^new$|^(add|apply|back|button|cancel|change|clear|close|confirm|continue|delete|done|edit|explore|hide|invite|next|ok|open|remove|resend|reset|restore|retry|save|see|send|share|show|sign|skip|submit|undo|view)(?=[A-Z]|$)/;

// Words that make copy sound like an advert or a machine, never like Al Leith Racing.
const FILLER = [
  /\bseamless(ly)?\b/i,
  /\beffortless(ly)?\b/i,
  /\belevate[sd]?\b/i,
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
  /\bgame[- ]?changer\b/i,
];
const MARKS = [
  { pattern: /!/, problem: 'has an exclamation mark' },
  { pattern: /—/, problem: 'has a long dash: use a full stop or a comma' },
  { pattern: /\p{Emoji_Presentation}/u, problem: 'has an emoji' },
];
const SENTENCE_END = /[.!?]+["”’)\]]*(?=\s|$)/;
const COUNTED = /^(.*): (\d+) (words|sentences) \(at most \d+\)$/;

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

/** Counts sentences by . ? or ! at the end; "…" is a pause, and dots in numbers or short forms do not count. */
function countSentences(text) {
  const prose = text.replace(/\b(e\.g|i\.e|etc)\./gi, 'abbr');
  const ends = prose.match(new RegExp(`[^\\s.!?]${SENTENCE_END.source}`, 'g')) ?? [];
  const tail = prose.split(new RegExp(SENTENCE_END.source)).pop() ?? '';
  return ends.length + (/[\p{L}\p{N}]/u.test(tail) ? 1 : 0);
}

/** The key's own name; for a plural form such as viewComments.other, the name before it. */
function namePart(key) {
  const parts = key.split('.');
  const last = parts.at(-1);
  return PLURAL_FORMS.has(last) && parts.length > 1 ? parts.at(-2) : last;
}

/** Says what kind of words a text is, from its key name and its last mark. */
function kindOf(key, text) {
  const name = namePart(key);
  if (TITLE_KEYS.has(name)) return 'title';
  if (NOTE_KEY.test(name)) return 'note';
  if (/[.!?]["”’)\]]*$/.test(text.trim())) return 'explanation';
  return BUTTON_KEY.test(name) || key.startsWith('tabs.') ? 'button' : 'label';
}

function mayBeLong(key) {
  return LONG_ALLOWED.some((pattern) => pattern.test(key));
}

function lengthProblems(key, text) {
  const kind = kindOf(key, text);
  const problems = [];
  const words = countWords(text);
  if (words > LIMITS[kind]) problems.push(`${kind}: ${words} words (at most ${LIMITS[kind]})`);
  const sentences = countSentences(text);
  if (sentences > MAX_SENTENCES[kind])
    problems.push(`${kind}: ${sentences} sentences (at most ${MAX_SENTENCES[kind]})`);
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

/** Finds the same words under two keys, so each thing is written once and shared. */
function repeats(pairs) {
  const byText = new Map();
  for (const [key, text] of pairs) {
    if (PLURAL_FORMS.has(key.split('.').at(-1)) || countWords(text) < REPEAT_MIN_WORDS) continue;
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
  const words = flatten(english);
  const checked = words.filter(([key]) => !mayBeLong(key));
  return [
    ...checked.flatMap(([key, text]) =>
      lengthProblems(key, text).map((problem) => ({ key, problem })),
    ),
    ...words.flatMap(([key, text]) =>
      styleProblems(text, 'en').map((problem) => ({ key, problem })),
    ),
    ...flatten(arabic).flatMap(([key, text]) =>
      styleProblems(text, 'ar').map((problem) => ({ key, problem: `Arabic ${problem}` })),
    ),
    ...repeats(checked),
  ];
}

/** True when a problem is the listed one, or the same count that has since gone down. */
function noWorse(problem, listed) {
  if (problem === listed) return true;
  const now = problem.match(COUNTED);
  const then = listed.match(COUNTED);
  return Boolean(now && then && now[1] === then[1] && now[3] === then[3] && +now[2] <= +then[2]);
}

/** Compares today's problems with the older words still to shorten ({ key: [problems] }). */
function compareToList(problems, list) {
  const fresh = problems.filter(
    ({ key, problem }) => !(list[key] ?? []).some((listed) => noWorse(problem, listed)),
  );
  const done = Object.keys(list).filter((key) => !problems.some((p) => p.key === key));
  return { fresh, done };
}

module.exports = {
  LIMITS,
  MAX_SENTENCES,
  compareToList,
  countSentences,
  countWords,
  findProblems,
  flatten,
  kindOf,
};
