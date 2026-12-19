import { fileURLToPath } from 'node:url';
import { databaseConnectionFromProcess } from './connection.js';
import { runMigrations } from './migrate.js';

// Run as a one-off task before each release: npm run db:migrate:built (this computer) or node dist/database/migrate.command.js (the image).
// Exit code 0 means the database is up to date; 1 stops the release before the new server starts.
const FOLDER = fileURLToPath(new URL('../../drizzle', import.meta.url));

async function main() {
  try {
    await runMigrations(databaseConnectionFromProcess(), FOLDER);
    console.log('The database is up to date.');
    return 0;
  } catch (error) {
    // The message only: the connection string holds the password.
    console.error(
      `Not migrated: ${error instanceof Error ? error.message : 'unknown error'}`,
    );
    return 1;
  }
}

process.exitCode = await main();
