/**
 * The email already typed on Sign in, handed to Forgot password so it is not typed twice. Kept only
 * in memory (not in the address of the screen), because the address is sent to usage reports.
 */
let handedOver: string | undefined;

export function handOverEmail(email: string | undefined) {
  handedOver = email;
}

/** The handed-over email, once: a later visit starts with an empty box. */
export function takeHandedOverEmail(): string | undefined {
  const email = handedOver;
  handedOver = undefined;
  return email;
}
