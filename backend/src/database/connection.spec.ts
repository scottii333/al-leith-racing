import { readFileSync } from 'node:fs';
import {
  addressWithPassword,
  databaseConnection,
  databaseConnectionFromProcess,
} from './connection.js';

const url = 'postgres://u:p@db.example.com:5432/alr';

describe('databaseConnection', () => {
  it('sends no TLS settings for the practice database on this computer', () => {
    expect(
      databaseConnection({
        DATABASE_URL: 'postgres://u:p@localhost:5433/alr',
        DATABASE_SSL: false,
      }),
    ).toEqual({ connectionString: 'postgres://u:p@localhost:5433/alr' });
  });

  it('checks who answers, with the Amazon RDS certificates kept in certs/, when TLS is on', () => {
    const connection = databaseConnection({
      DATABASE_URL: url,
      DATABASE_SSL: true,
    });
    expect(connection.ssl).toMatchObject({
      rejectUnauthorized: true,
      minVersion: 'TLSv1.2',
    });
    const ca = (connection.ssl as { ca: string }).ca;
    expect(ca.match(/BEGIN CERTIFICATE/g)?.length).toBeGreaterThan(50);
  });

  it('keeps the bundle readable as plain certificates only, with no key', () => {
    const ca = readFileSync(
      new URL('../../certs/rds-global-bundle.pem', import.meta.url),
      'utf8',
    );
    expect(ca).not.toContain('PRIVATE KEY');
  });

  it('refuses a missing certificate file instead of falling back to no check', () => {
    expect(() =>
      databaseConnection({
        DATABASE_URL: url,
        DATABASE_SSL: true,
        DATABASE_SSL_CA_FILE: '/nonexistent.pem',
      }),
    ).toThrow();
  });
});

describe('databaseConnectionFromProcess', () => {
  it('reads only the database settings, so a one-off task needs no Cognito settings', () => {
    expect(
      databaseConnectionFromProcess({ DATABASE_URL: url, DATABASE_SSL: 'true' })
        .ssl,
    ).toBeTruthy();
  });

  it('says plainly why it stopped when TLS is off for a database away from this computer', () => {
    expect(() => databaseConnectionFromProcess({ DATABASE_URL: url })).toThrow(
      /DATABASE_SSL/,
    );
  });

  it('puts a separately given password into the address, encoded', () => {
    expect(
      databaseConnection({
        DATABASE_URL: 'postgres://alr_app@localhost:5433/alr',
        DATABASE_PASSWORD: 'p@ss/word',
        DATABASE_SSL: false,
      }).connectionString,
    ).toBe('postgres://alr_app:p%40ss%2Fword@localhost:5433/alr');
  });

  it('leaves the address as it is when no separate password is given', () => {
    expect(addressWithPassword(url)).toBe(url);
  });
});
