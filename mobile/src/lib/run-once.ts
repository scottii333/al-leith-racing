/**
 * Runs the task unless one is already on its way, and lets the next tap in even when it throws.
 * A dropped call gives back nothing, so a second tap never asks our server twice.
 */
export async function runOnce<T>(
  busy: { current: boolean },
  task: () => Promise<T>,
): Promise<T | undefined> {
  if (busy.current) return undefined;
  busy.current = true;
  try {
    return await task();
  } finally {
    busy.current = false;
  }
}
