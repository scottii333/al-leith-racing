import { drizzle } from 'drizzle-orm/node-postgres';
import { z } from 'zod';
import { cleanUpEnvSchema } from '../config/cleanup-env.js';
import { databaseConnectionFromProcess } from '../database/connection.js';
import { pushSenderFor } from '../push-sender/push-sender.module.js';
import { S3MediaStorage } from '../storage/media-storage.js';
import { reportLine } from './cleanup.rules.js';
import { runCleanUp } from './cleanup.run.js';

// Runs every night as its own small task on AWS (decision 0122): npm run cleanup, or node dist/cleanup/cleanup.command.js in the image.
async function main() {
  const settings = cleanUpEnvSchema.safeParse(process.env);
  if (!settings.success) throw new Error(z.prettifyError(settings.error));
  const { MEDIA_BUCKET, CLEAN_UP_DELETES, PUSH_APNS_APPLICATION_ARN } =
    settings.data;
  const db = drizzle({ connection: databaseConnectionFromProcess() });
  try {
    const counts = await runCleanUp({
      db,
      storage: new S3MediaStorage(MEDIA_BUCKET),
      push: pushSenderFor(PUSH_APNS_APPLICATION_ARN),
      deletes: CLEAN_UP_DELETES,
    });
    console.log(reportLine(counts));
  } finally {
    await db.$client.end();
  }
}

try {
  await main();
} catch (error) {
  // The message only: the connection string holds the password. A database error keeps its real reason in "cause".
  const { message } =
    error instanceof Error && error.cause instanceof Error
      ? error.cause
      : (error as Error);
  console.error(`Clean-up failed: ${message}`);
  process.exitCode = 1;
}
