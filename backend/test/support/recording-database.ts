import { drizzle } from 'drizzle-orm/node-postgres';
import type { Database } from '../../src/database/database.js';

export type Statement = { sql: string; params: unknown[] };

// What the stand-in answers a statement with: rows (each one a list of values), or an error to throw.
type Answer = unknown[][] | Error;

// A database for unit tests: it keeps every statement a repository sends, so the SQL can be read without a
// real database. The whole-server tests in this folder are what run the same queries on a real one.
export function recordingDatabase(
  answer: (statement: Statement) => Answer = () => [],
) {
  const statements: Statement[] = [];
  const client = {
    query(config: { text: string }, params: unknown[] = []) {
      const statement = { sql: config.text, params };
      statements.push(statement);
      const result = answer(statement);
      return result instanceof Error
        ? Promise.reject(result)
        : Promise.resolve({
            rows: result,
            rowCount: result.length,
            fields: [],
          });
    },
  };
  const db = drizzle({ client } as never) as unknown as Database;
  return { db, statements };
}

// Every statement that is not the transaction's own begin and commit.
export function worked(statements: Statement[]): Statement[] {
  return statements.filter(({ sql }) => !/^(begin|commit|rollback)/.test(sql));
}

// The statement without the schema name and brackets, so a test reads the rule and not drizzle's layout.
export function plain(sql: string): string {
  return sql.replaceAll('"app".', '').replace(/[()]/g, '');
}
