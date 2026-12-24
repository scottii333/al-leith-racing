import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../../src/database/database.js';
import { runMigrations } from '../../src/database/migrate.js';
import type { FakeMediaStorage } from '../support/fake-media-storage.js';
import type { FakeTranslator } from '../support/fake-translator.js';
import { onServer } from '../support/global-setup.js';
import { seedSampleStable } from './sample-stable.js';
import { NOW, steady } from './steady.js';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type Line = `${Method} /${string}`;
type Options = { by?: string; body?: object; status?: number };
type Sample = {
  // Only written when no pass was sent, as from a phone with no account.
  request: { method: string; path: string; noAccount?: true; body?: object };
  status: number;
  answer?: unknown;
};
// The answer as the test needs it for its next call; the sample keeps the whole of it.
type Answer = { id: string; next: string; key: string; version: number };

export type SampleServer = {
  db: Database;
  storage: FakeMediaStorage;
  translator: FakeTranslator;
  take: (name: string, line: Line, options?: Options) => Promise<Answer>;
  matchSaved: (file: string) => Promise<void>;
  stop: () => Promise<void>;
};

// The real server on an empty database of its own, so no other test file's rows can get into a sample.
export async function startSampleServer(): Promise<SampleServer> {
  const shared = process.env.DATABASE_URL!;
  const name = `${process.env.TEST_DATABASE ?? 'alr_e2e'}_samples`;
  const address = new URL(shared);
  address.pathname = `/${name}`;
  const drop = `drop database if exists ${name} with (force)`;
  await onServer(shared, drop);
  await onServer(shared, `create database ${name}`);
  await runMigrations({ connectionString: address.href }, './drizzle');

  // The server's day never changes, so a race "from today on" is the same race every year.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(NOW) });
  process.env.DATABASE_URL = address.href;
  // Loaded only now, because the server reads its settings once, when its code is loaded.
  const { createTestApp } = await import('../support/test-app.js');
  const { app, db, storage, translator } = await createTestApp();
  await seedSampleStable(db);

  const samples: Record<string, Sample | undefined> = {};
  return {
    db,
    storage,
    translator,
    take: async (sample, line, options = {}) => {
      if (sample in samples) throw new Error(`Two samples named "${sample}"`);
      samples[sample] = undefined;
      const { answer, saved } = await ask(app, line, options);
      samples[sample] = saved;
      return answer as Answer;
    },
    matchSaved: (file) => {
      // A half-made file must never be saved over a good one.
      const failed = Object.keys(samples).filter((name) => !samples[name]);
      expect(failed, 'samples that failed').toEqual([]);
      return expect(
        `${steady(JSON.stringify(samples, null, 2))}\n`,
        'the app reads these answers: see docs/testing.md, "Samples for the app"',
      ).toMatchFileSnapshot(`../../samples/${file}.json`);
    },
    stop: async () => {
      await app.close();
      vi.useRealTimers();
      process.env.DATABASE_URL = shared;
      await onServer(shared, drop);
    },
  };
}

async function ask(
  app: INestApplication<App>,
  line: Line,
  { by, body, status = 200 }: Options,
) {
  const [method, path] = line.split(' ') as [Method, string];
  const verb = method.toLowerCase() as Lowercase<Method>;
  const call = request(app.getHttpServer())[verb](path);
  if (by) call.set('Authorization', `Bearer ${by}`);
  const res = await (body ? call.send(body) : call);
  // The answer is in the message, so a refused body says which box the server did not take.
  expect(res.status, `${line}: ${JSON.stringify(res.body)}`).toBe(status);
  const empty = status === 204;
  const saved: Sample = {
    request: {
      method,
      path,
      ...(!by && { noAccount: true }),
      ...(body && { body }),
    },
    status,
    ...(!empty && { answer: res.body as unknown }),
  };
  return { answer: res.body as unknown, saved };
}
