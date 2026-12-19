import { toAsciiDigits } from '@/lib/ascii-digits';
import { PASSWORD_MAX } from '@/features/settings/password-check';

/** The longest email address an account can have (Cognito's username limit, the same as the invite). */
export const EMAIL_MAX = 128;

/** The code box stops here: 6 digits and room for the spaces of a pasted one. */
export const CODE_BOX_MAX = 8;

/** Cognito accepts passwords up to this long; the box stops here, so a pasted page of text is cut. */
export { PASSWORD_MAX };

export type SignInCheck =
  { ok: true; email: string } | { ok: false; problem: 'email' | 'password' };

/**
 * A quick check on the phone before anything is sent: an email that looks like one and a password
 * that is not empty. The sign-in server checks everything again; this only saves a wasted try.
 */
export function checkSignInDetails(email: string, password: string): SignInCheck {
  const clean = cleanEmail(email);
  if (!clean) return { ok: false, problem: 'email' };
  if (password.length === 0 || password.length > PASSWORD_MAX) {
    return { ok: false, problem: 'password' };
  }
  return { ok: true, email: clean };
}

/** The email in lower case without spaces around it, or nothing when it does not look like one. */
export function cleanEmail(email: string): string | undefined {
  const clean = email.trim().toLowerCase();
  if (clean.length > EMAIL_MAX || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return undefined;
  return clean;
}

/** Cognito's "forgot password" code is 6 digits; spaces from copying it are left out. */
export function cleanResetCode(code: string): string | undefined {
  const clean = toAsciiDigits(code).replace(/\s/g, '');
  return /^\d{6}$/.test(clean) ? clean : undefined;
}
