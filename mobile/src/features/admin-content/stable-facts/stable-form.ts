import type { MessageKey } from '@/i18n';
import type { StableFigures } from '@/lib/api/admin-content-stable';

/** Each of the eleven figures: where it sits in the contract, its words and the most our server takes. */
export const FIGURES = [
  { key: 'horsesTotal', label: 'adminContent.stable.horses', max: 9_999 },
  { key: 'stables', label: 'adminContent.stable.stables', max: 999 },
  { key: 'countries', label: 'adminContent.stable.countries', max: 99 },
  { key: 'winsTotal', label: 'adminContent.stable.wins', max: 9_999 },
  { key: 'uaeWins', label: 'adminContent.stable.wins', max: 9_999 },
  { key: 'uaeRuns', label: 'adminContent.stable.runs', max: 99_999 },
  { key: 'uaePlacings', label: 'adminContent.stable.placings', max: 9_999 },
  { key: 'uaePrizeAed', label: 'adminContent.stable.prize', max: 2_000_000_000 },
  { key: 'franceWins', label: 'adminContent.stable.franceWins', max: 9_999 },
  { key: 'ukWins', label: 'adminContent.stable.ukWins', max: 9_999 },
  { key: 'europePlacings', label: 'adminContent.stable.placings', max: 9_999 },
] as const satisfies readonly { key: string; label: MessageKey; max: number }[];

export type FigureKey = (typeof FIGURES)[number]['key'];

/** The words in front of each figure. */
export const LABEL_OF = Object.fromEntries(FIGURES.map(({ key, label }) => [key, label])) as Record<
  FigureKey,
  MessageKey
>;

/** The three boxes of figures, in the order the canvas draws them. */
export const GROUPS = [
  {
    title: 'adminContent.stable.groups.stable',
    keys: ['horsesTotal', 'stables', 'countries', 'winsTotal'],
  },
  {
    title: 'adminContent.stable.groups.uae',
    keys: ['uaeWins', 'uaeRuns', 'uaePlacings', 'uaePrizeAed'],
  },
  {
    title: 'adminContent.stable.groups.europe',
    keys: ['franceWins', 'ukWins', 'europePlacings'],
  },
] as const satisfies readonly { title: MessageKey; keys: readonly FigureKey[] }[];

/** What the boxes hold while the admin types: each figure as the digits typed, and the day as `YYYY-MM-DD`. */
export type StableForm = { digits: Record<FigureKey, string>; asOf: string };

export type FigureProblem = 'whole' | 'tooBig';

const LIMIT = Object.fromEntries(FIGURES.map(({ key, max }) => [key, max])) as Record<
  FigureKey,
  number
>;

/** The most digits a figure can have, so typing stops there. */
export const maxDigits = (key: FigureKey): number => String(LIMIT[key]).length;

/** The most a figure may be. */
export const maxOf = (key: FigureKey): number => LIMIT[key];

const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';
const PERSIAN = '۰۱۲۳۴۵۶۷۸۹';

/** The digits of what was typed, whatever script the phone's keyboard wrote them in; every other mark is dropped. */
export function digitsOf(typed: string, key: FigureKey): string {
  const latin = Array.from(typed, (mark) => {
    const arabic = ARABIC_INDIC.indexOf(mark);
    if (arabic >= 0) return String(arabic);
    const persian = PERSIAN.indexOf(mark);
    return persian >= 0 ? String(persian) : mark;
  }).join('');
  return latin
    .replace(/\D/g, '')
    .replace(/^0+(?=\d)/, '')
    .slice(0, maxDigits(key));
}

/** What a box holds when the server's figures are loaded. */
export function formFrom(facts: StableFigures): StableForm {
  return {
    asOf: facts.asOf,
    digits: {
      horsesTotal: String(facts.horsesTotal),
      stables: String(facts.stables),
      countries: String(facts.countries),
      winsTotal: String(facts.winsTotal),
      uaeWins: String(facts.uae.wins),
      uaeRuns: String(facts.uae.runs),
      uaePlacings: String(facts.uae.placings),
      uaePrizeAed: String(facts.uae.prizeAed),
      franceWins: String(facts.europe.franceWins),
      ukWins: String(facts.europe.ukWins),
      europePlacings: String(facts.europe.placings),
    },
  };
}

/** The problem with one figure: left empty, or more than our server takes. */
export function figureProblem(key: FigureKey, digits: string): FigureProblem | undefined {
  if (digits === '') return 'whole';
  return Number(digits) > LIMIT[key] ? 'tooBig' : undefined;
}

/** Every figure that has a problem, in the order the boxes are drawn. */
export function formProblems(form: StableForm): { key: FigureKey; problem: FigureProblem }[] {
  return FIGURES.flatMap(({ key }) => {
    const problem = figureProblem(key, form.digits[key]);
    return problem ? [{ key, problem }] : [];
  });
}

/** True once any figure or the day differs from what was loaded. */
export function isChanged(form: StableForm, facts: StableFigures): boolean {
  const loaded = formFrom(facts);
  return (
    form.asOf !== loaded.asOf || FIGURES.some(({ key }) => form.digits[key] !== loaded.digits[key])
  );
}

/** The figures to send. Only call it when `formProblems` found none. */
export function figuresFrom(form: StableForm): StableFigures {
  const at = (key: FigureKey) => Number(form.digits[key]);
  return {
    horsesTotal: at('horsesTotal'),
    stables: at('stables'),
    countries: at('countries'),
    winsTotal: at('winsTotal'),
    uae: {
      wins: at('uaeWins'),
      runs: at('uaeRuns'),
      placings: at('uaePlacings'),
      prizeAed: at('uaePrizeAed'),
    },
    europe: { franceWins: at('franceWins'), ukWins: at('ukWins'), placings: at('europePlacings') },
    asOf: form.asOf,
  };
}

/** The form's day as the phone's own date, at the start of that day, so the calendar shows the same day. */
export function dayFrom(isoDay: string): Date {
  const [year = 0, month = 1, day = 1] = isoDay.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** A date the calendar chose as `YYYY-MM-DD`, in the phone's own day. */
export function isoDayOf(date: Date): string {
  const two = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** Today in the UAE, which is the last day our server accepts, as the phone's own date. */
export function uaeToday(now: Date = new Date()): Date {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai' }).format(now);
  return dayFrom(day);
}
