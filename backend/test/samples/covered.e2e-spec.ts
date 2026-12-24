import { readdirSync, readFileSync } from 'node:fs';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { createTestApp } from '../support/test-app.js';

// Addresses with no sample, and why. Adding one here is a choice someone can see in the pull request.
const NO_SAMPLE: Record<string, string> = {
  'GET /health': 'asked by AWS, not by the app',
  'GET /ready': 'asked by AWS, not by the app',
  'GET /horses/{slug}': 'the app reads the whole list',
  'GET /race-days': 'the app carries its own calendar',
  'POST /race-days': 'the app has no screen for it',
  'DELETE /race-days/{id}': 'the app has no screen for it',
  'POST /notifications/{id}/read': 'the app marks them all at once',
  'DELETE /members/{id}/account': 'the app has no screen for it yet',
  'POST /updates/{id}/restore': 'the app has no button for it',
  'POST /updates/{updateId}/comments/{id}/restore':
    'the app has no button for it',
  'POST /horses/{id}/restore': 'the app has no button for it',
  'POST /horse-wins/{id}/restore': 'the app has no button for it',
  'POST /race-entries/{id}/restore': 'the app has no button for it',
};

const SAMPLES = new URL('../../samples/', import.meta.url);

type Paths = Record<string, Record<string, unknown>>;
type Saved = Record<string, { request?: { method: string; path: string } }>;

// The fewest open parts wins, as in the server: /updates/uploads is never read as /updates/{id}.
function addressOf(method: string, path: string, addresses: string[]) {
  const parts = path.split('?')[0]!.split('/');
  const fits = (address: string) => {
    const [verb, pattern] = address.split(' ') as [string, string];
    const wanted = pattern.split('/');
    return (
      verb === method &&
      wanted.length === parts.length &&
      wanted.every((part, n) => part.startsWith('{') || part === parts[n])
    );
  };
  const open = (address: string) => address.split('{').length;
  return addresses.filter(fits).sort((a, b) => open(a) - open(b))[0];
}

describe('samples: every address', () => {
  it('has a sample, or a reason not to have one', async () => {
    const { app } = await createTestApp();
    const res = await request(app.getHttpServer() as App).get('/docs-json');
    await app.close();
    const { paths } = res.body as { paths: Paths };
    const addresses = Object.entries(paths).flatMap(([path, verbs]) =>
      Object.keys(verbs).map((verb) => `${verb.toUpperCase()} ${path}`),
    );
    const sampled = readdirSync(SAMPLES)
      .flatMap((file) =>
        Object.values(
          JSON.parse(readFileSync(new URL(file, SAMPLES), 'utf8')) as Saved,
        ),
      )
      .flatMap(({ request: sent }) =>
        sent ? [addressOf(sent.method, sent.path, addresses)] : [],
      );
    const missing = addresses.filter((address) => !sampled.includes(address));
    expect(missing.sort()).toEqual(Object.keys(NO_SAMPLE).sort());
  });
});
