import { parseArgs } from 'node:util';
import { drizzle } from 'drizzle-orm/node-postgres';
import { databaseConnectionFromProcess } from '../connection.js';
import { seedContent } from './content-seed.repository.js';

// npm run build, then npm run db:seed:content. Real public facts, so it runs in every place, production included. Safe to run again: it adds only what is missing.
async function main() {
  const { values } = parseArgs({ options: { overwrite: { type: 'boolean' } } });
  // The same link as the server, so on AWS it is encrypted and the database's certificate is checked.
  const db = drizzle({ connection: databaseConnectionFromProcess() });
  try {
    const result = await seedContent(db, { overwrite: values.overwrite });
    console.log(
      `Added ${result.trainers} trainers, ${result.horses} horses, ${result.wins} wins` +
        (result.stableFacts ? ' and the stable numbers.' : '.'),
    );
    return 0;
  } finally {
    await db.$client.end();
  }
}

process.exitCode = await main();
