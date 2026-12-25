import type { IconName } from '@/components/ui/icon';
import type { MessageKey } from '@/i18n';
import type { RecordEntry } from '@/lib/api/admin-record-read';

type Say = (key: MessageKey, values?: Record<string, string>) => string;

/** One thing the screen draws: a day's title, or an entry with its place in that day's card. */
export type RecordListItem =
  | { type: 'day'; id: number; day: string; moment: string; first: boolean }
  | { type: 'entry'; entry: RecordEntry; first: boolean; last: boolean };

/** The day of a moment in the phone's own time zone, as "2026-12-18". */
export function dayKey(moment: string, timeZone?: string): string {
  // The US order (month/day/year) never changes between phones, so it is safe to split.
  const [month = '', day = '', year = ''] = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone,
  })
    .format(new Date(moment))
    .split('/');
  return `${year}-${month}-${day}`;
}

/**
 * The entries in our server's order (newest first), cut into days: a title, then that day's
 * entries inside one rounded card.
 */
export function recordListItems(
  entries: readonly RecordEntry[],
  timeZone?: string,
): RecordListItem[] {
  const items: RecordListItem[] = [];
  let current = '';
  entries.forEach((entry, at) => {
    const day = dayKey(entry.createdAt, timeZone);
    const starts = day !== current;
    current = day;
    if (starts)
      items.push({ type: 'day', id: entry.id, day, moment: entry.createdAt, first: at === 0 });
    const next = entries[at + 1];
    const last = !next || dayKey(next.createdAt, timeZone) !== day;
    items.push({ type: 'entry', entry, first: starts, last });
  });
  return items;
}

/** Whether a day is today, yesterday or an older date; `now` is a time in milliseconds. */
export function dayName(
  day: string,
  now: number,
  timeZone?: string,
): 'today' | 'yesterday' | 'date' {
  const today = dayKey(new Date(now).toISOString(), timeZone);
  if (day === today) return 'today';
  const [year = 0, month = 1, date = 1] = today.split('-').map(Number);
  // Counting back a calendar day, not 24 hours, so a clock change cannot skip a day.
  const before = new Date(Date.UTC(year, month - 1, date - 1)).toISOString().slice(0, 10);
  return day === before ? 'yesterday' : 'date';
}

// A name sits between these two marks: they keep it from mixing with Arabic around it, and they
// show where to make it bold.
const START = '\u2068';
const END = '\u2069';

const MARKS = /[\u2068\u2069]/g;

const isolate = (name: string) => `${START}${name.replace(MARKS, '')}${END}`;

/** A sentence with its names cut out: `strong` parts are names. */
export function sentenceParts(sentence: string): { text: string; strong: boolean }[] {
  return sentence
    .split(/[\u2068\u2069]/)
    .map((text, at) => ({ text, strong: at % 2 === 1 }))
    .filter((part) => part.text !== '');
}

/** The sentence as a screen reader says it, without the marks. */
export const plainSentence = (sentence: string) => sentence.replace(MARKS, '');

const CONTENT: Partial<Record<RecordEntry['table'], 'update' | 'comment' | 'race'>> = {
  updates: 'update',
  update_comments: 'comment',
  race_entries: 'race',
};

// What the admin edits in the public content; the wins here are the public ones.
const PUBLIC_CONTENT: Partial<Record<RecordEntry['table'], 'win' | 'horse' | 'trainer'>> = {
  wins: 'win',
  horses: 'horse',
  trainers: 'trainer',
};

const AREA_WORDS = {
  wins: 'adminRecord.areas.wins',
  horses: 'adminRecord.areas.horses',
  trainers: 'adminRecord.areas.team',
  stable_facts: 'adminRecord.areas.stableNumbers',
} as const satisfies Partial<Record<RecordEntry['table'], MessageKey>>;

const REPORT_ACTION_WORDS = {
  remove_content: 'adminRecord.actions.removeContent',
  remove_access: 'admin.detail.remove',
  no_action: 'adminReports.noAction',
} as const satisfies Record<string, MessageKey>;

function accountLine(entry: RecordEntry): MessageKey | undefined {
  if (entry.action === 'invite')
    return entry.details.again ? 'adminRecord.lines.invitedAgain' : 'adminRecord.lines.invited';
  if (entry.action === 'rename') return 'adminRecord.lines.renamed';
  if (entry.action === 'delete_account')
    return entry.byAdmin ? 'adminRecord.lines.deletedAccount' : 'adminRecord.lines.accountDeleted';
  return entry.action === 'remove' ? 'adminRecord.lines.removed' : undefined;
}

function publicLine(entry: RecordEntry): MessageKey | undefined {
  const { action, table } = entry;
  if (table === 'stable_facts')
    return action === 'update' ? 'adminRecord.lines.stableNumbers' : undefined;
  if (table === 'trainers' && action === 'reorder') return 'adminRecord.lines.reorderedTeam';
  const what = PUBLIC_CONTENT[table];
  if (!what) return undefined;
  if (action === 'create') return `adminRecord.lines.added.${what}`;
  if (action === 'update') return `adminRecord.lines.edited.${what}`;
  if (action === 'hide') return `adminRecord.lines.hid.${what}`;
  return action === 'restore' ? `adminRecord.lines.restored.${what}` : undefined;
}

function contentLine(entry: RecordEntry): MessageKey | undefined {
  const known = publicLine(entry);
  if (known) return known;
  const what = CONTENT[entry.table];
  if (!what) return undefined;
  if (entry.action === 'hide') return `adminRecord.lines.hid.${what}`;
  return entry.action === 'restore' ? `adminRecord.lines.restored.${what}` : undefined;
}

function otherLine(entry: RecordEntry): MessageKey | undefined {
  if (entry.action === 'close_report')
    return entry.details.action
      ? 'adminRecord.lines.closedReport'
      : 'adminRecord.lines.closedReportPlain';
  if (entry.action === 'remove' && entry.table === 'race_days')
    return entry.details.venue
      ? 'adminRecord.lines.raceDayRemoved'
      : 'adminRecord.lines.raceDayRemovedPlain';
  return undefined;
}

/** Which sentence tells what happened: an entry of a kind the app does not know still gets one. */
function lineKey(entry: RecordEntry): MessageKey {
  const known = entry.table === 'profiles' ? accountLine(entry) : contentLine(entry);
  return known ?? otherLine(entry) ?? 'adminRecord.lines.other';
}

/** The account's name; under a first invite it carries the role too ("Karl Burke as Trainer"), all in bold. */
function accountName(entry: RecordEntry, say: Say): string {
  const name = (entry.account?.fullName ?? say('adminRecord.deleted')).replace(MARKS, '');
  const { role, again } = entry.details;
  const named =
    entry.action === 'invite' && role && !again
      ? say('adminRecord.lines.asRole', { name, role: say(`members.roles.${role}`) })
      : name;
  return `${START}${named}${END}`;
}

/** What happened, as one sentence with the names between the marks, in the phone's language. */
export function recordSentence(entry: RecordEntry, say: Say): string {
  const { details } = entry;
  return say(lineKey(entry), {
    who: isolate(entry.actor.fullName),
    name: accountName(entry, say),
    action: details.action ? say(REPORT_ACTION_WORDS[details.action]) : '',
    venue: details.venue ? isolate(details.venue) : '',
  });
}

/** The person's full email under an account's invite, correction or removal; nothing when deleted. */
export function recordEmail(entry: RecordEntry): string | undefined {
  const about = entry.action === 'invite' || entry.action === 'rename' || entry.action === 'remove';
  return entry.table === 'profiles' && about ? entry.account?.email : undefined;
}

/** The grey line under a closed report: what it was about; nothing for other entries or an unknown kind. */
export function recordReported(entry: RecordEntry, say: Say): string | undefined {
  const { kind } = entry.details;
  return entry.action === 'close_report' && kind ? say(`adminRecord.reported.${kind}`) : undefined;
}

/** The grey line under an invite that made a review account, so the record shows who gave the mark. */
export function recordReview(entry: RecordEntry, say: Say): string | undefined {
  const review = entry.action === 'invite' && entry.details.account === 'review';
  return review ? say('admin.reviewAccount') : undefined;
}

/** The grey line under a change of the public content: which part it was about. */
export function recordArea(entry: RecordEntry, say: Say): string | undefined {
  const words = AREA_WORDS[entry.table as keyof typeof AREA_WORDS];
  return words ? say(words) : undefined;
}

const ICONS: Record<RecordEntry['action'], IconName> = {
  invite: 'user-plus',
  rename: 'pencil',
  change_role: 'user',
  remove: 'user-minus',
  hide: 'eye-slash',
  restore: 'check-circle',
  close_report: 'flag',
  create: 'plus-circle',
  update: 'pencil',
  reorder: 'reorder',
  delete_account: 'user-minus',
  other: 'gear',
};

/** The picture on an entry's tile: what kind of thing was done. */
export function recordIcon(entry: RecordEntry): IconName {
  if (entry.table === 'stable_facts') return 'chart-bar';
  return entry.action === 'remove' && entry.table !== 'profiles' ? 'trash' : ICONS[entry.action];
}
