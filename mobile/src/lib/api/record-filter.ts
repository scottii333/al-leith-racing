import { type ReportedKind } from '@/lib/api/admin-record-read';

/** The lines of the Filter sheet's "Show" box, as our server knows them (`GET /audit-log?show=`). */
export const SHOW_KINDS = [
  'invites',
  'name_corrections',
  'access_removed',
  'reports_closed',
  'hidden_or_restored',
  'race_days_removed',
  'content_changes',
] as const;
export type ShowKind = (typeof SHOW_KINDS)[number];

/** The parts of the public content a "Content changes" entry can be about (`&content=`). */
export const CONTENT_KINDS = ['wins', 'team', 'horses', 'stable_numbers'] as const;
export type ContentKind = (typeof CONTENT_KINDS)[number];

/** What the admin chose on the Filter sheet; a missing part means "All", "Anything" or "Any". */
export type RecordFilter = {
  show?: ShowKind;
  reported?: ReportedKind;
  content?: ContentKind;
  month?: number;
  year?: number;
};

export const NO_FILTER: RecordFilter = {};

/** "Reported" and "Content" belong to one Show line each, so they are dropped under any other. */
export function tidyFilter(filter: RecordFilter): RecordFilter {
  const { reported, content, ...rest } = filter;
  return {
    ...rest,
    ...(filter.show === 'reports_closed' && reported && { reported }),
    ...(filter.show === 'content_changes' && content && { content }),
  };
}

/** Whether any choice is on; the Filter button on the record turns dark then. */
export const isFiltered = (filter: RecordFilter): boolean =>
  Object.values(tidyFilter(filter)).some((choice) => choice !== undefined);

/** The question's tail for our server: only the choices that are on. */
export function filterQuery(filter: RecordFilter, timeZone: string): string {
  const { show, reported, content, month, year } = tidyFilter(filter);
  const parts = [
    show && `show=${show}`,
    reported && `reported=${reported}`,
    content && `content=${content}`,
    year !== undefined && `year=${year}`,
    month !== undefined && `month=${month}`,
    // The day an entry falls on is the day the phone shows, so the server needs the phone's zone.
    (month !== undefined || year !== undefined) && `timeZone=${encodeURIComponent(timeZone)}`,
  ].filter((part) => part !== undefined && part !== false && part !== '');
  return parts.map((part) => `&${part}`).join('');
}

export const phoneTimeZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;
