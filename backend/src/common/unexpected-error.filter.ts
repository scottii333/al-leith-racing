import {
  type ArgumentsHost,
  Catch,
  HttpException,
  IntrinsicException,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { DrizzleQueryError } from 'drizzle-orm';
import { DatabaseError } from 'pg';

const CODE = /^[0-9A-Z_]{3,30}$/;
const NAME = /^[\w$.]{1,63}$/;
// Errors can point at each other in a loop, so the walk down the chain stops after a few steps.
const MAX_CAUSES = 10;

// Stands in for a failed save in the log: Drizzle and the driver put the saved values (an email, a full
// name) in the message, the query and the details, so only the code and the names are kept.
class DatabaseFailure extends Error {
  constructor(
    errorClass: string,
    readonly code: string | undefined,
    readonly table: string | undefined,
    readonly constraint: string | undefined,
    frames: string,
  ) {
    super(
      `Database error in ${errorClass}${code ? `, code ${code}` : ''}${table ? `, table ${table}` : ''}`,
    );
    this.name = 'DatabaseFailure';
    this.stack = `${this.name}: ${this.message}${frames}`;
  }
}

// Nest's default handler logs the whole error and answers 500; this one answers the same, but a
// database error is logged without its values. Every other error is passed on as it is.
@Catch()
export class UnexpectedErrorFilter extends BaseExceptionFilter {
  override catch(exception: unknown, host: ArgumentsHost) {
    super.catch(withoutValues(exception), host);
  }
}

function withoutValues(exception: unknown) {
  if (
    !(exception instanceof Error) ||
    exception instanceof HttpException ||
    exception instanceof IntrinsicException
  )
    return exception;

  let isDatabase = false;
  let code: string | undefined;
  let table: string | undefined;
  let constraint: string | undefined;
  let link: unknown = exception;
  for (let i = 0; i < MAX_CAUSES && link instanceof Error; i++) {
    if (link instanceof DrizzleQueryError || link instanceof DatabaseError)
      isDatabase = true;
    code ??= pick(link, 'code', CODE);
    if (link instanceof DatabaseError) {
      table ??= pick(link, 'table', NAME);
      constraint ??= pick(link, 'constraint', NAME);
    }
    link = link.cause;
  }
  if (!isDatabase) return exception;

  const errorClass = NAME.test(exception.constructor.name)
    ? exception.constructor.name
    : 'Error';
  return new DatabaseFailure(
    errorClass,
    code,
    table,
    constraint,
    framesOf(exception),
  );
}

// Only a value that looks like a code or a name is kept, so nothing typed by a person can pass.
function pick(error: Error, key: string, pattern: RegExp) {
  const value = (error as unknown as Record<string, unknown>)[key];
  return typeof value === 'string' && pattern.test(value) ? value : undefined;
}

// The first lines of a stack repeat the message, so only what follows the message is kept: where it failed.
function framesOf(error: Error) {
  const stack = error.stack ?? '';
  const start = stack.indexOf(`${error.message}\n    at `);
  return start === -1 ? '' : stack.slice(start + error.message.length);
}
