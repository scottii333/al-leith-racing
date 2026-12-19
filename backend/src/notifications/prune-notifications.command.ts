import { drizzle } from 'drizzle-orm/node-postgres';
import {
  pruneReadNotifications,
  READ_NOTIFICATION_DAYS,
} from './notifications.repository.js';

// Meant to run daily as a scheduled task once deployed: npm run notifications:prune. Safe to run again.
async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('Not run: DATABASE_URL is not set.');
    return 1;
  }
  const db = drizzle(url);
  try {
    const deleted = await pruneReadNotifications(db);
    console.log(
      `Deleted ${deleted} notifications read more than ${READ_NOTIFICATION_DAYS} days ago.`,
    );
    return 0;
  } finally {
    await db.$client.end();
  }
}

process.exitCode = await main();
