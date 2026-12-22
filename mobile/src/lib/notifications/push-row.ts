import type { PermissionState } from './push-registration';

/** What the visitors' row on the bell page offers: ask now, open the phone's Settings, or nothing. */
export type PushRow = 'ask' | 'settings' | 'none';

/** An iPhone that said yes needs no row; one that never answered can still be asked; a "no" can only be undone in Settings. */
export function pushRowFor(permission: PermissionState | undefined): PushRow {
  if (permission === 'undetermined') return 'ask';
  if (permission === 'denied') return 'settings';
  return 'none';
}

/** Does what the row says. A person who never answered gets the phone's own question. */
export async function pressPushRow(
  row: PushRow,
  steps: { ask: () => Promise<unknown>; openSettings: () => Promise<unknown> },
): Promise<void> {
  if (row === 'ask') await steps.ask();
  else if (row === 'settings') await steps.openSettings();
}
