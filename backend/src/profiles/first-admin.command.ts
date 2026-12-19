import { parseArgs } from 'node:util';
import { drizzle } from 'drizzle-orm/node-postgres';
import { databaseConnectionFromProcess } from '../database/connection.js';
import { z } from 'zod';
import { createFirstAdmin } from './first-admin.repository.js';
import { firstAdminSchema } from './first-admin.schemas.js';

// Run once per environment: npm run admin:first -- --email <email> --name "<full name>" --cognito-id <sub>
const ANSWERS = {
  'admin-exists':
    'Not created: this database already has a system admin. Invite new members from the app.',
  'already-used':
    'Not created: this email or Cognito account already belongs to another profile.',
} as const;

async function main() {
  const { values } = parseArgs({
    options: {
      email: { type: 'string' },
      name: { type: 'string' },
      'cognito-id': { type: 'string' },
    },
  });
  const input = firstAdminSchema.safeParse({
    email: values.email,
    fullName: values.name,
    cognitoId: values['cognito-id'],
  });
  if (!input.success) {
    console.error(z.prettifyError(input.error));
    return 1;
  }
  const db = drizzle({ connection: databaseConnectionFromProcess() });
  try {
    const result = await createFirstAdmin(db, input.data);
    if (!result.done) {
      console.error(ANSWERS[result.reason]);
      return 1;
    }
    console.log(`Created the system admin profile ${result.id}.`);
    return 0;
  } finally {
    await db.$client.end();
  }
}

process.exitCode = await main();
