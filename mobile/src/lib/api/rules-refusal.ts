import { record } from '@/lib/api/read';

/** The code on our server's 403 when the member has not agreed to the current community rules (decision 0076). */
export const RULES_NOT_AGREED_CODE = 'community_rules_not_agreed';

/** True when this refused answer says the member must agree to the community rules first. */
export async function isRulesRefusal(response: Response): Promise<boolean> {
  if (response.status !== 403) return false;
  try {
    return record(await response.json())?.errorCode === RULES_NOT_AGREED_CODE;
  } catch {
    // A 403 whose body is empty or not JSON is an ordinary refusal.
    return false;
  }
}

/**
 * Runs `ask` for the first caller, and callers that arrive meanwhile wait for the same run, so calls
 * refused together ask once. It never fails: a lost answer only means the next refusal asks again.
 */
export function askOnce(ask: () => Promise<void>): () => Promise<void> {
  let running: Promise<void> | undefined;
  return () => {
    running ??= Promise.resolve()
      .then(ask)
      .catch(() => undefined)
      .finally(() => {
        running = undefined;
      });
    return running;
  };
}

let readAccount: () => Promise<void> = () => Promise.resolve();

/** The sign-in code says how to ask our server who this is again, as this folder sits below it and cannot import it. */
export function setAccountReader(read: () => Promise<void>) {
  readAccount = read;
}

/** Asks who this is again after a rules refusal, so the session learns it must show the rules. */
export const askAccountAgain = askOnce(() => readAccount());
