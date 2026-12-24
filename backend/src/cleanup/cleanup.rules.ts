// Which stored files nobody needs any more (decision 0122). Facts go in and a plan comes out, so every rule is tested without AWS and without a database.

/** A removed update or horse can be brought back this long; after that its files may go. */
export const BRING_BACK_DAYS = 14;
/** A younger file may belong to a post that is being written right now. */
export const MIN_FILE_AGE_DAYS = 2;
/** The most files one run may delete, so a mistake stays small and is seen the next morning. */
export const MAX_FILES = 100;
export const READ_NOTIFICATION_DAYS = 90;
export const VISITOR_PHONE_DAYS = 90;

/** The members' own folders: the only ones the clean-up may delete from. */
export const MEMBER_FOLDERS = ['updates', 'horses', 'profiles'] as const;
/** The public team and wins photos: looked at and counted, never deleted. */
export const PUBLIC_FOLDER = 'content';

const DAY_MS = 24 * 60 * 60 * 1000;
export const daysBefore = (now: Date, days: number) =>
  new Date(now.getTime() - days * DAY_MS);

// The only names our server gives a member's file, so anything else in the bucket is left alone.
const MEMBER_FILE = new RegExp(
  `^(${MEMBER_FOLDERS.join('|')})/[0-9a-f-]{36}/[0-9a-f-]{36}\\.(jpg|png|heic|mp4|mov)$`,
);

export type StoredName = { key: string; uploadedAt: Date };
/** A row that names a file, and when that row's update or horse was removed (null: it is still there, or an open report keeps it). */
export type FilePointer = { key: string; removedAt: Date | null };

export type FilePlan = {
  /** Files seen in the members' folders. */
  seen: number;
  /** The names that may go in this run: files of something removed, and files no row names. */
  removed: string[];
  unused: string[];
  /** Over the most a run may delete: the next runs take them. */
  waiting: number;
  /** In a members' folder, but with a name our server never makes. */
  unknown: number;
  /** Public photos no row names. */
  unusedPublic: number;
};

export const isIn = (folders: string[], key: string) =>
  folders.some((folder) => key.startsWith(folder));

export function planFiles(
  files: StoredName[],
  pointers: FilePointer[],
  now: Date,
  /** Folders of trainers with an open report. A file edited out of the update has no row any more, so every file there that no row names waits. */
  reportedFolders: string[] = [],
): FilePlan {
  const bringBackEnds = daysBefore(now, BRING_BACK_DAYS);
  const youngest = daysBefore(now, MIN_FILE_AGE_DAYS);
  const named = new Set(pointers.map(({ key }) => key));
  // Two rows can name one file: a single row that still needs it keeps it.
  const needed = new Set(
    pointers
      .filter(({ removedAt }) => !removedAt || removedAt > bringBackEnds)
      .map(({ key }) => key),
  );
  const isPublic = ({ key }: StoredName) => key.startsWith(`${PUBLIC_FOLDER}/`);
  const members = files.filter((file) => !isPublic(file));
  const free = files
    // A database that names no file at all is empty or the wrong one, so then nothing may go.
    .filter(() => named.size > 0)
    .filter(({ key, uploadedAt }) => uploadedAt <= youngest && !needed.has(key))
    .sort((a, b) => a.uploadedAt.getTime() - b.uploadedAt.getTime());
  const may = free
    .filter(({ key }) => MEMBER_FILE.test(key))
    .filter(({ key }) => named.has(key) || !isIn(reportedFolders, key));
  const go = may.slice(0, MAX_FILES).map(({ key }) => key);
  return {
    seen: members.length,
    removed: go.filter((key) => named.has(key)),
    unused: go.filter((key) => !named.has(key)),
    waiting: may.length - go.length,
    unknown: members.filter(({ key }) => !MEMBER_FILE.test(key)).length,
    unusedPublic: free.filter(isPublic).length,
  };
}

export type CleanUpCounts = Record<keyof FilePlan, number> & {
  /** False: this run only reports. */
  deletes: boolean;
  notifications: number;
  visitorPhones: number;
};

// The one line a run writes. The alarm in infra/ looks for its first two words, so they never change alone.
export function reportLine(counts: CleanUpCounts): string {
  const files = counts.removed + counts.unused;
  return [
    counts.deletes
      ? 'Clean-up finished.'
      : 'Clean-up finished (report only, nothing was deleted).',
    `Files of members: ${counts.seen}.`,
    `${counts.deletes ? 'Deleted' : 'Would be deleted'}: ${files} files (${counts.removed} of things removed over ${BRING_BACK_DAYS} days ago, ${counts.unused} never posted or replaced), ${counts.notifications} read notifications and ${counts.visitorPhones} visitors' phones older than ${READ_NOTIFICATION_DAYS} days.`,
    `Left alone: ${counts.waiting} files over the limit of ${MAX_FILES} a run, ${counts.unknown} with an unknown name, ${counts.unusedPublic} unused public photos.`,
  ].join(' ');
}
