import { drizzle } from 'drizzle-orm/node-postgres';
import { z } from 'zod';
import { cleanUpEnvSchema } from '../config/cleanup-env.js';
import { databaseConnectionFromProcess } from '../database/connection.js';
import { S3MediaStorage } from '../storage/media-storage.js';
import { reportLine } from './cleanup.rules.js';
import { runCleanUp } from './cleanup.run.js';

// Runs every night as its own small task on AWS (decision 0122): npm run cleanup, or node dist/cleanup/cleanup.command.js in the image.
async function main() {
  const settings = cleanUpEnvSchema.safeParse(process.env);
  if (!settings.success) throw new Error(z.prettifyError(settings.error));
  const { MEDIA_BUCKET } = settings.data;
  const db = drizzle({ connection: databaseConnectionFromProcess() });
  try {
    const storage = new S3MediaStorage(MEDIA_BUCKET);
    console.log(reportLine(await runCleanUp({ db, storage })));
  } finally {
    await db.$client.end();
  }
}

try {
  await main();
} catch (error) {
  // The message only: the connection string holds the password.
  console.error(
    `Clean-up failed: ${error instanceof Error ? error.message : 'unknown error'}`,
  );
  process.exitCode = 1;
}
