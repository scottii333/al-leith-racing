import { getTableColumns, getTableName, is } from 'drizzle-orm';
import { PgTable } from 'drizzle-orm/pg-core';
import * as schema from '../database/schema/index.js';
import { FILE_COLUMNS } from './cleanup.repository.js';

describe('FILE_COLUMNS', () => {
  it('holds every column that names a stored file, so a new one can never be forgotten', () => {
    // Every column whose name in the database ends in _key names a stored file.
    const inTheSchema = Object.values(schema)
      .filter((table) => is(table, PgTable))
      .flatMap((table) =>
        Object.values(getTableColumns(table))
          .filter(({ name }) => name.endsWith('_key'))
          .map(({ name }) => `${getTableName(table)}.${name}`),
      );
    const known = FILE_COLUMNS.map(
      ({ table, key }) => `${getTableName(table)}.${key.name}`,
    );
    expect(known.sort()).toEqual(inTheSchema.sort());
    expect(known).toHaveLength(7);
  });
});
