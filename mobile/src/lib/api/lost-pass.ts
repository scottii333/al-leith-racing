import { askOnce } from '@/lib/api/rules-refusal';

let checkPass: () => Promise<void> = () => Promise.resolve();

/** The sign-in code says how to look at the pass again, as this folder sits below it and cannot import it. */
export function setPassChecker(check: () => Promise<void>) {
  checkPass = check;
}

/** A call had no pass to send: finds out whether Cognito refused it, which ends the session, or the phone is offline. */
export const checkPassAgain = askOnce(() => checkPass());
