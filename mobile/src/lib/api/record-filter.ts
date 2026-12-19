import { REPORTED_KINDS, type ReportedKind } from '@/lib/api/admin-record-read';

/** The lines of the Filter sheet's "Show" box, as our server knows them (`GET /audit-log?show=`). */
export const SHOW_KINDS = [
  'invites',
  'name_corrections',
  'access_removed',
  'reports_closed',
  'hidden_or_restored',
  'race_days_removed',
] as const;
export type ShowKind = (typeof SHOW_KINDS)[number];

/** What the admin chose on the Filter sheet; a missing part means "All", "Anything" or "Any". */
export type RecordFilter = {
  show?: ShowKind;
  reported?: ReportedKind;
  month?: number;
  year?: number;
};

export const NO_FILTER: RecordFilter = {};

/** "Reported" only makes sense for closed reports, so it is dropped when Show is anything else. */
export function tidyFilter(filter: RecordFilter): RecordFilter {
  const { reported, ...rest } = filter;
  return filter.show === 'reports_closed' && reported ? { ...rest, reported } : rest;
}

/** Whether any choice is on; the Filter button on the record turns dark then. */
export const isFiltered = (filter: RecordFilter): boolean =>
  Object.values(tidyFilter(filter)).some((choice) => choice !== undefined);

/** The question's tail for our server: only the choices that are on. */
export function filterQuery(filter: RecordFilter, timeZone: string): string {
  const { show, reported, month, year } = tidyFilter(filter);
  const parts = [
    show && `show=${show}`,
    reported && `reported=${reported}`,
    year !== undefined && `year=${year}`,
    month !== undefined && `month=${month}`,
    // The day an entry falls on is the day the phone shows, so the server needs the phone's zone.
    (month !== undefined || year !== undefined) && `timeZone=${encodeURIComponent(timeZone)}`,
  ].filter((part) => part !== undefined && part !== false && part !== '');
  return parts.map((part) => `&${part}`).join('');
}

export const phoneTimeZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;

export { REPORTED_KINDS };
