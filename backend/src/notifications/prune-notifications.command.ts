import { drizzle } from 'drizzle-orm/node-postgres';
import { databaseConnectionFromProcess } from '../database/connection.js';
import {
  pruneReadNotifications,
  READ_NOTIFICATION_DAYS,
} from './notifications.repository.js';

// Meant to run daily as a scheduled task once deployed: npm run notifications:prune. Safe to run again.
async function main() {
  let connection;
  try {
    connection = databaseConnectionFromProcess();
  } catch (error) {
    console.error(`Not run: ${error instanceof Error ? error.message : error}`);
    return 1;
  }
  const db = drizzle({ connection });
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
