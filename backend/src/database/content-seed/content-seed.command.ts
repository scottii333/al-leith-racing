import { parseArgs } from 'node:util';
import { drizzle } from 'drizzle-orm/node-postgres';
import { z } from 'zod';
import { seedContent } from './content-seed.repository.js';

// npm run build, then npm run db:seed:content. Safe to run again: it adds only what is missing. Add `-- --overwrite` to set the words and figures back to the seed's.
async function main() {
  const { values } = parseArgs({ options: { overwrite: { type: 'boolean' } } });
  const url = z.url().parse(process.env.DATABASE_URL);
  const db = drizzle(url);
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
