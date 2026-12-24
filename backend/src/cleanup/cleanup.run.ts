import type { Database } from '../database/database.js';
import type { PushSender } from '../push-sender/push-sender.js';
import type { MediaStorage } from '../storage/media-storage.js';
import {
  countReadNotifications,
  countVisitorPhones,
  deleteReadNotifications,
  deleteVisitorPhones,
  filePointers,
  letGo,
  reportedFolders,
} from './cleanup.repository.js';
import {
  BRING_BACK_DAYS,
  daysBefore,
  isIn,
  MEMBER_FOLDERS,
  planFiles,
  PUBLIC_FOLDER,
  READ_NOTIFICATION_DAYS,
  VISITOR_PHONE_DAYS,
  type CleanUpCounts,
  type FilePlan,
} from './cleanup.rules.js';

export type CleanUpParts = {
  db: Database;
  storage: MediaStorage;
  push: PushSender;
  /** False: only count and report (decision 0122). */
  deletes: boolean;
};

// One night's run. Any problem stops it, and the next night starts again from what is really there.
export async function runCleanUp(
  parts: CleanUpParts,
  now = new Date(),
): Promise<CleanUpCounts> {
  const { db, storage, push, deletes } = parts;
  const files = await Promise.all(
    [...MEMBER_FOLDERS, PUBLIC_FOLDER].map((folder) =>
      storage.list(`${folder}/`),
    ),
  );
  // Read after the files, so a file posted in between is already named.
  const plan = planFiles(
    files.flat(),
    await filePointers(db),
    now,
    await reportedFolders(db),
  );
  const { removed, unused } = deletes
    ? await deleteFiles(parts, plan, now)
    : plan;
  const readBefore = daysBefore(now, READ_NOTIFICATION_DAYS);
  const seenBefore = daysBefore(now, VISITOR_PHONE_DAYS);
  const counts = {
    ...plan,
    deletes,
    removed: removed.length,
    unused: unused.length,
  };
  if (!deletes)
    return {
      ...counts,
      notifications: await countReadNotifications(db, readBefore),
      visitorPhones: await countVisitorPhones(db, seenBefore),
    };
  const notifications = await deleteReadNotifications(db, readBefore);
  const phones = await deleteVisitorPhones(db, seenBefore);
  await push.forgetAll(phones);
  return { ...counts, notifications, visitorPhones: phones.length };
}

async function deleteFiles(
  { db, storage }: CleanUpParts,
  plan: FilePlan,
  now: Date,
) {
  await letGo(db, plan.removed, daysBefore(now, BRING_BACK_DAYS));
  // Asked once more just before deleting: a file that any row names by now, or that was reported by now, stays.
  const named = new Set((await filePointers(db)).map(({ key }) => key));
  const reported = await reportedFolders(db);
  const free = (key: string) => !named.has(key);
  const removed = plan.removed.filter(free);
  const unused = plan.unused.filter((key) => free(key) && !isIn(reported, key));
  await storage.deleteMany([...removed, ...unused]);
  return { removed, unused };
}
