import type { Database } from '../database/database.js';
import type { MediaStorage } from '../storage/media-storage.js';
import {
  countReadNotifications,
  countVisitorPhones,
  filePointers,
} from './cleanup.repository.js';
import {
  daysBefore,
  MEMBER_FOLDERS,
  planFiles,
  PUBLIC_FOLDER,
  READ_NOTIFICATION_DAYS,
  VISITOR_PHONE_DAYS,
  type CleanUpCounts,
} from './cleanup.rules.js';

export type CleanUpParts = { db: Database; storage: MediaStorage };

// One night's run (decision 0122). It only counts.
export async function runCleanUp(
  { db, storage }: CleanUpParts,
  now = new Date(),
): Promise<CleanUpCounts> {
  const files = await Promise.all(
    [...MEMBER_FOLDERS, PUBLIC_FOLDER].map((folder) =>
      storage.list(`${folder}/`),
    ),
  );
  // Read after the files, so a file posted in between is already named.
  const { go: _, ...plan } = planFiles(
    files.flat(),
    await filePointers(db),
    now,
  );
  return {
    ...plan,
    notifications: await countReadNotifications(
      db,
      daysBefore(now, READ_NOTIFICATION_DAYS),
    ),
    visitorPhones: await countVisitorPhones(
      db,
      daysBefore(now, VISITOR_PHONE_DAYS),
    ),
  };
}
