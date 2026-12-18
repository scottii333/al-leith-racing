import {
  ConsoleLogger,
  Controller,
  Get,
  NotFoundException,
  type INestApplication,
} from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { DrizzleQueryError } from 'drizzle-orm';
import { DatabaseError } from 'pg';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { UnexpectedErrorFilter } from './unexpected-error.filter.js';

const EMAIL = 'karl.burke@example.com';
const FULL_NAME = 'Karl Burke';
const GENERIC_ANSWER = { statusCode: 500, message: 'Internal server error' };

// Built the way the driver and Drizzle build it: the saved values sit in the message, the query's
// parameters and the driver's "detail" line.
function failedSave() {
  const driver = new DatabaseError(
    'duplicate key value violates unique constraint "profiles_email_key"',
    100,
    'error',
  );
  driver.code = '23505';
  driver.table = 'profiles';
  driver.constraint = 'profiles_email_key';
  driver.detail = `Key (email)=(${EMAIL}) already exists.`;
  return new DrizzleQueryError(
    'insert into "app"."profiles" ("email", "full_name") values ($1, $2)',
    [EMAIL, FULL_NAME],
    driver,
  );
}

let thrown: unknown;

@Controller()
class FailingController {
  @Get('fail')
  fail() {
    throw thrown;
  }
}

describe('UnexpectedErrorFilter', () => {
  let app: INestApplication<App>;
  let written: string[];

  beforeEach(async () => {
    written = [];
    const record = (chunk: string | Uint8Array) => {
      written.push(String(chunk));
      return true;
    };
    vi.spyOn(process.stdout, 'write').mockImplementation(record);
    vi.spyOn(process.stderr, 'write').mockImplementation(record);

    const moduleRef = await Test.createTestingModule({
      controllers: [FailingController],
      providers: [{ provide: APP_FILTER, useClass: UnexpectedErrorFilter }],
    }).compile();
    // The same one-line-per-log setup as the real server (src/main.ts).
    app = moduleRef.createNestApplication({
      logger: new ConsoleLogger({ json: true }),
    });
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    vi.restoreAllMocks();
  });

  const logged = () => written.join('');
  const hit = () => request(app.getHttpServer()).get('/fail');

  it('logs no email and no full name when a database save fails', async () => {
    thrown = failedSave();

    await hit();

    expect(logged()).not.toContain(EMAIL);
    expect(logged()).not.toContain(FULL_NAME);
    expect(logged()).not.toContain('insert into');
    expect(logged()).not.toContain('params');
  });

  it('logs the database error code, class, table and rule instead', async () => {
    thrown = failedSave();

    await hit();

    expect(logged()).toContain('"code":"23505"');
    expect(logged()).toContain('DrizzleQueryError');
    expect(logged()).toContain('"table":"profiles"');
    expect(logged()).toContain('"constraint":"profiles_email_key"');
  });

  it('still shows where in our code the save failed', async () => {
    thrown = failedSave();

    await hit();

    expect(logged()).toContain('unexpected-error.filter.spec');
  });

  it('answers a database error with the same generic 500 as any unexpected error', async () => {
    thrown = failedSave();
    const databaseAnswer = await hit();
    thrown = new Error('Something broke');
    const otherAnswer = await hit();

    expect(databaseAnswer.status).toBe(500);
    expect(databaseAnswer.body).toEqual(GENERIC_ANSWER);
    expect(databaseAnswer.body).toEqual(otherAnswer.body);
  });

  it('logs no email when another error wraps the database error', async () => {
    thrown = new Error(`Could not save ${EMAIL}`, { cause: failedSave() });

    const answer = await hit();

    expect(answer.body).toEqual(GENERIC_ANSWER);
    expect(logged()).not.toContain(EMAIL);
    expect(logged()).not.toContain(FULL_NAME);
    expect(logged()).toContain('"code":"23505"');
  });

  it('keeps a code from an error that is not the database server (a connection that failed)', async () => {
    const refused = Object.assign(new Error('connect ECONNREFUSED'), {
      code: 'ECONNREFUSED',
    });
    thrown = new DrizzleQueryError('select 1', undefined, refused);

    await hit();

    expect(logged()).toContain('"code":"ECONNREFUSED"');
  });

  it('still logs the message and stack of an error that is not a database error', async () => {
    thrown = new Error('Something broke in the stable');

    const answer = await hit();

    expect(answer.body).toEqual(GENERIC_ANSWER);
    expect(logged()).toContain('Something broke in the stable');
    expect(logged()).toContain('unexpected-error.filter.spec');
  });

  it('answers a handled error as before and logs nothing', async () => {
    thrown = new NotFoundException('No such horse');

    const answer = await hit();

    expect(answer.status).toBe(404);
    expect(answer.body).toEqual({
      statusCode: 404,
      message: 'No such horse',
      error: 'Not Found',
    });
    expect(logged()).not.toContain('"level":"error"');
  });
});
