// Only these facts leave the server, and none of them is about a person (decision 0066).
const SHOWN = [
  'role',
  'account',
  'kind',
  'action',
  'raceDate',
  'venue',
] as const;

// Entries written before decision 0066 hold names and emails, and the record cannot be rewritten, so they are left out here.
export function shownDetails(details: unknown): Record<string, string> {
  if (typeof details !== 'object' || details === null) return {};
  const saved = details as Record<string, unknown>;
  const shown: Record<string, string> = {};
  for (const key of SHOWN) {
    const value = saved[key];
    if (typeof value === 'string') shown[key] = value;
  }
  return shown;
}
