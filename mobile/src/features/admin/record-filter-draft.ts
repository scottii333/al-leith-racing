import { yearChoices } from '@/components/ui/year-choices';
import type { Language } from '@/i18n';
import {
  CONTENT_KINDS,
  type ContentKind,
  type RecordFilter,
  SHOW_KINDS,
  type ShowKind,
  tidyFilter,
} from '@/lib/api/record-filter';
import { REPORTED_KINDS, type ReportedKind } from '@/lib/api/admin-record-read';
import { intlLocale } from '@/lib/intl-locale';

/** The year a moment falls in on the phone's own calendar, as the server counts a date; nothing for a bad moment. */
function momentYear(moment: string): number | undefined {
  const year = new Date(moment).getFullYear();
  return Number.isNaN(year) ? undefined : year;
}

// The system started in 2026, so the record holds nothing older; the list never starts later than this.
const FIRST_RECORD_YEAR = 2026;

// The wheel also offers the next years, so it never ends at this year (the owner's choice, 2026-12-21).
const YEARS_AHEAD = 4;

/**
 * The year choices, oldest first: from the year of the oldest entry loaded so far, or 2026 when that
 * is later, to four years after this year (or a later entry's year if the clock was set back), and always the year
 * already chosen. Only 20 entries load at a time, so 2026 keeps an older year from going missing.
 */
export function recordYears(
  moments: readonly string[],
  currentYear: number,
  chosen?: number,
): number[] {
  const years = moments.map(momentYear).filter((year): year is number => year !== undefined);
  const last = years.reduce((latest, year) => Math.max(latest, year), currentYear + YEARS_AHEAD);
  const first = years.reduce(
    (oldest, year) => Math.min(oldest, year),
    Math.min(FIRST_RECORD_YEAR, currentYear),
  );
  return yearChoices(Math.min(first, chosen ?? first), Math.max(last, chosen ?? last));
}

/** January to December in the phone's language, for the month box. */
export function monthNames(language: Language): string[] {
  const format = new Intl.DateTimeFormat(intlLocale(language), {
    month: 'long',
    timeZone: 'UTC',
  });
  return Array.from({ length: 12 }, (_, month) =>
    format.format(new Date(Date.UTC(2026, month, 15))),
  );
}

/** The "All" row first, then the seven kinds, as the Show box lists them. */
export const SHOW_CHOICES: readonly ('all' | ShowKind)[] = ['all', ...SHOW_KINDS];

/** "Anything" first, then what a closed report can be about. */
export const REPORTED_CHOICES: readonly ('any' | ReportedKind)[] = ['any', ...REPORTED_KINDS];

/** "Anything" first, then the parts of the public content. */
export const CONTENT_CHOICES: readonly ('any' | ContentKind)[] = ['any', ...CONTENT_KINDS];

/** The Content box takes the Reported box's place while Show is "Content changes". */
export const contentOn = (draft: RecordFilter): boolean => draft.show === 'content_changes';

/** The Reported box can only be used while Show is "Reports closed". */
export const reportedOn = (draft: RecordFilter): boolean => draft.show === 'reports_closed';

/** A new Show choice; "All" clears it, and "Reported" goes with any other kind. */
export function withShow(draft: RecordFilter, id: string | undefined): RecordFilter {
  const show = SHOW_KINDS.find((kind) => kind === id);
  return tidyFilter({ ...draft, show });
}

/** A new Reported choice; "Anything" clears it. */
export function withReported(draft: RecordFilter, id: string | undefined): RecordFilter {
  const reported = REPORTED_KINDS.find((kind) => kind === id);
  return tidyFilter({ ...draft, reported });
}

/** A new Content choice; "Anything" clears it. */
export function withContent(draft: RecordFilter, id: string | undefined): RecordFilter {
  const content = CONTENT_KINDS.find((kind) => kind === id);
  return tidyFilter({ ...draft, content });
}

/** The date boxes' choice goes into the draft as it is, so "Any" stays empty. */
export const withDate = (
  draft: RecordFilter,
  next: { month?: number; year?: number },
): RecordFilter => ({ ...draft, month: next.month, year: next.year });
