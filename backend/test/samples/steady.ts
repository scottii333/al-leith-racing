// The moment the server's clock stands at while samples are made.
export const NOW = '2026-06-15T08:00:00.000Z';

const TEST_ID = '00000000-0000-4000-8000-';
const ANY_ID =
  /[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/g;
const ANY_MOMENT = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z/g;
// Every moment a test writes itself is before the clock above; the database's own clock is later.
const MADE_IDS_START_AT = 901;

// The nth id a test gives its own rows, easy to tell apart from one the database made.
export const testId = (n: number) => `${TEST_ID}${String(n).padStart(12, '0')}`;

// A moment on the days before the clock above, so rows have an order that never changes.
export const daysBefore = (days: number) =>
  new Date(new Date(NOW).getTime() - days * 24 * 60 * 60 * 1000);

// Ids and times made by the server differ on every run, so they are numbered in the order they appear.
// Only the exact shape is replaced: an id or time sent in another shape stays, and the sample no longer matches.
export function steady(json: string): string {
  const made = new Map<string, string>();
  return json
    .replace(ANY_ID, (id) => {
      if (id.startsWith(TEST_ID)) return id;
      if (!made.has(id)) made.set(id, testId(MADE_IDS_START_AT + made.size));
      return made.get(id)!;
    })
    .replace(ANY_MOMENT, (moment) => (moment > NOW ? NOW : moment));
}
