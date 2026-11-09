/** The longest email address the standards allow (RFC 5321). */
export const EMAIL_MAX = 254;

/** Passwords are cut off well above any real one, so a pasted page of text is refused here. */
export const PASSWORD_MAX = 128;

export type SignInCheck =
  { ok: true; email: string } | { ok: false; problem: 'email' | 'password' };

/**
 * A quick check on the phone before anything is sent: an email that looks like one and a password
 * that is not empty. The sign-in server checks everything again; this only saves a wasted try.
 */
export function checkSignInDetails(email: string, password: string): SignInCheck {
  const cleanEmail = email.trim().toLowerCase();
  if (cleanEmail.length > EMAIL_MAX || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, problem: 'email' };
  }
  if (password.length === 0 || password.length > PASSWORD_MAX) {
    return { ok: false, problem: 'password' };
  }
  return { ok: true, email: cleanEmail };
}
