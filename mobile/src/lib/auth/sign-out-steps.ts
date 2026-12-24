type Step = () => Promise<unknown>;

/** How long a step may keep a person waiting at sign out. */
const LIMIT_MS = 3000;

let before: Step | undefined;
const after = new Set<() => void>();

/** Something to do once the phone has no member, even one whose sign-in was never restored. */
export function afterSignOut(step: () => void): () => void {
  after.add(step);
  return () => void after.delete(step);
}

export function runAfterSignOut(): void {
  after.forEach((step) => step());
}

/** One thing to do while the person is still signed in, such as telling our server to forget their phone. */
export function setBeforeSignOut(step: Step | undefined): void {
  before = step;
}

/** Runs that step. Whatever it does, it never stops a sign out: a failure or a slow step is let go. */
export async function runBeforeSignOut(limitMs = LIMIT_MS): Promise<void> {
  const step = before;
  if (!step) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, limitMs);
  });
  try {
    await Promise.race([step().then(() => undefined), late]);
  } catch {
    // A failed step must never keep a person signed in.
  } finally {
    clearTimeout(timer);
  }
}
