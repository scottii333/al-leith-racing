import { drizzle } from 'drizzle-orm/node-postgres';
import { databaseConnectionFromProcess } from '../database/connection.js';
import {
  DEV_TRAINER_NAME,
  seedDevTestUpdates,
} from './dev-test-updates.repository.js';
import { devSeedRefusal } from './dev-test-updates.safety.js';

// Development only: npm run build, then npm run db:seed:dev. Safe to run again: it adds only what is missing.
const ANSWERS = {
  'no-trainer': `Not run: no trainer account named ${DEV_TRAINER_NAME} in this database.`,
  'many-trainers': `Not run: more than one trainer account is named ${DEV_TRAINER_NAME}.`,
} as const;

async function main() {
  // Checked before connecting, so a deployed database is never even reached.
  const refusal = devSeedRefusal(process.env);
  if (refusal) {
    console.error(refusal);
    return 1;
  }
  const db = drizzle({ connection: databaseConnectionFromProcess() });
  try {
    const result = await seedDevTestUpdates(db);
    if (!result.done) {
      console.error(ANSWERS[result.reason]);
      return 1;
    }
    if (result.updates === 0) {
      console.log('Nothing added: the test updates are already there.');
      return 0;
    }
    const horse = result.horseAdded ? ' (and one test horse)' : '';
    console.log(
      `Added ${result.updates} test updates${horse}, ${result.likes} likes, ${result.comments} comments, ${result.views} views.`,
    );
    return 0;
  } finally {
    await db.$client.end();
  }
}

process.exitCode = await main();
