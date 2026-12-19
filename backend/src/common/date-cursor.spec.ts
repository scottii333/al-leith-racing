import {
  dateCursorSchema,
  readDateCursor,
  writeDateCursor,
} from './date-cursor.js';

const id = '01938a52-7c00-7000-8000-000000000001';

describe('date cursor', () => {
  it('reads back what it writes', () => {
    expect(readDateCursor(writeDateCursor('2027-01-15', id))).toEqual({
      date: '2027-01-15',
      id,
    });
    expect(readDateCursor(undefined)).toBeUndefined();
    expect(readDateCursor(`2027-13-01_${id}`)).toBeUndefined();
  });

  it('refuses anything else, so no stray text reaches a query', () => {
    for (const bad of [
      id,
      '2027-01-15',
      `2027-1-15_${id}`,
      `2027-01-15_${id}x`,
      `2027-99-99_${id}`,
      `2027-02-30_${id}`,
    ]) {
      expect(dateCursorSchema.safeParse(bad).success).toBe(false);
    }
  });
});
