import { drizzle } from 'drizzle-orm/node-postgres';
import { databaseConnectionFromProcess } from '../database/connection.js';
import { seedPreview } from './preview-seed.repository.js';
import { previewSeedRefusal } from './preview-seed.safety.js';

// The work of `npm run seed:preview`, apart from the command file so a test can run it with its own settings. Returns the exit code.
export async function runPreviewSeed(env: NodeJS.ProcessEnv): Promise<number> {
  // Before any connection, so a live database is never even reached.
  const refusal = previewSeedRefusal(env);
  if (refusal) {
    console.error(refusal);
    return 1;
  }
  let connection;
  try {
    connection = databaseConnectionFromProcess(env);
  } catch (error) {
    console.error(
      `Not run: ${error instanceof Error ? error.message : 'the database settings are wrong'}`,
    );
    return 1;
  }
  const db = drizzle({ connection });
  try {
    const result = await seedPreview(db);
    console.log(
      `Sample data: ${result.members} members, ${result.horses} horses, ${result.races} races (${result.racesMoved} moved forward), ${result.wins} wins, ${result.updates} updates with ${result.likes} likes, ${result.comments} comments and ${result.views} views added.`,
    );
    if (Object.values(result).every((count) => count === 0))
      console.log('Nothing new: the sample data is already there.');
    return 0;
  } finally {
    await db.$client.end();
  }
}
