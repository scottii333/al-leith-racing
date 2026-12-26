import type { PhoneLanguage } from '@/lib/api/devices';

export type PermissionState = 'granted' | 'denied' | 'undetermined';

/** What registering needs from the phone and from our server; the real ones are in `push.ts`. */
export type PushParts = {
  isIphone: boolean;
  /** True only when sure: a member whose sign-in is still being restored must not be told as a visitor. */
  nobodySignedIn: () => Promise<boolean>;
  permission: () => Promise<PermissionState>;
  /** Shows the phone's own question once; a person who already answered is not asked again. */
  ask: () => Promise<PermissionState>;
  /** Apple's push address of this phone, or nothing when the phone has none. */
  address: () => Promise<string | undefined>;
  language: () => PhoneLanguage;
  register: (
    phone: { pushToken: string; language: PhoneLanguage },
    signedIn: boolean,
  ) => Promise<boolean>;
  unregister: (pushToken: string, signedIn: boolean) => Promise<boolean>;
  /** Whether our server may still hold this phone for a member; kept on the phone, so a closed app remembers. */
  memberHeld: { get: () => boolean; set: (held: boolean) => void };
};

export type RegisterResult = 'registered' | 'no-permission' | 'unsupported' | 'failed';

type Memory = {
  lastSent?: string;
  address?: string;
  // After the phone was forgotten, Apple's late answers must not register it again for the old person.
  quiet: boolean;
};

type Ctx = { parts: PushParts; memory: Memory };
type Who = { signedIn: boolean; id: string };

async function permitted(parts: PushParts, mayAsk: boolean): Promise<boolean> {
  let permission = await parts.permission();
  if (permission === 'undetermined' && mayAsk) permission = await parts.ask();
  return permission === 'granted';
}

async function sendOnce(
  { parts, memory }: Ctx,
  pushToken: string,
  who: Who,
): Promise<RegisterResult> {
  const language = parts.language();
  const key = `${pushToken}|${who.id}|${language}`;
  if (key === memory.lastSent) return 'registered';
  // Noted before sending: a member's message whose answer got lost may still have been saved.
  if (who.signedIn) parts.memberHeld.set(true);
  const saved = await parts.register({ pushToken, language }, who.signedIn);
  if (!saved) return 'failed';
  if (!who.signedIn) parts.memberHeld.set(false);
  memory.lastSent = key;
  return 'registered';
}

/** Asks our server to forget this phone. Apple gives the address even when notifications are off. */
async function unregisterThisPhone({ parts, memory }: Ctx, signedIn: boolean): Promise<boolean> {
  // Kept, so the event Apple sends with the address never makes the app ask for it again.
  memory.address ??= await parts.address();
  if (!memory.address) return false;
  const gone = await parts.unregister(memory.address, signedIn);
  if (gone) {
    // With the record gone, the same news has to be sent again.
    memory.lastSent = undefined;
    parts.memberHeld.set(false);
  }
  return gone;
}

// A sign-out our server never heard: there is no visitor to register, so the phone is forgotten.
async function withoutPermission(ctx: Ctx, who: Who): Promise<RegisterResult> {
  if (!who.signedIn && ctx.parts.memberHeld.get()) await unregisterThisPhone(ctx, false);
  return 'no-permission';
}

async function send(ctx: Ctx, who: Who, mayAsk: boolean, known?: string): Promise<RegisterResult> {
  const { parts, memory } = ctx;
  if (!parts.isIphone) return 'unsupported';
  try {
    // Asked first, so a tap on "Turn on" shows the phone's question even when nothing can be sent.
    const allowed = await permitted(parts, mayAsk);
    // Our server would take a visitor message with this phone's key as a sign-out.
    if (!who.signedIn && !(await parts.nobodySignedIn())) return 'failed';
    if (!allowed) return await withoutPermission(ctx, who);
    memory.address = known ?? memory.address ?? (await parts.address());
    if (!memory.address) return 'failed';
    return await sendOnce(ctx, memory.address, who);
  } catch {
    return 'failed';
  }
}

// Not held back by the permission: it can be turned on in Settings without the app being opened.
async function forgetNow(ctx: Ctx, signedIn: boolean): Promise<boolean> {
  ctx.memory.quiet = true;
  ctx.memory.lastSent = undefined;
  if (!ctx.parts.isIphone) return false;
  try {
    // Noted before asking, so a sign-out with no internet is still owed at the next start.
    if (signedIn) ctx.parts.memberHeld.set(true);
    return await unregisterThisPhone(ctx, signedIn);
  } catch {
    return false;
  }
}

/**
 * Registers and forgets this phone one at a time and never sends the same news twice. A new address
 * from Apple only goes into the next message, never asks Apple for another one: that loop made
 * build 5 send thousands of messages a minute.
 */
export function createPhoneRegistrar(parts: PushParts) {
  let queue: Promise<unknown> = Promise.resolve();
  const memory: Memory = { quiet: false };
  const ctx: Ctx = { parts, memory };

  const inOrder = <T>(job: () => Promise<T>): Promise<T> => {
    const next = queue.then(job, job);
    queue = next.catch(() => undefined);
    return next;
  };

  return {
    register: (signedIn: boolean, id: string, mayAsk: boolean) =>
      inOrder(() => {
        memory.quiet = false;
        return send(ctx, { signedIn, id }, mayAsk);
      }),
    /** Apple gave a new address: remember it and tell our server, without asking Apple again. */
    addressChanged: (token: string, signedIn: boolean, id: string) =>
      inOrder(async (): Promise<RegisterResult> => {
        memory.address = token;
        return memory.quiet ? 'failed' : send(ctx, { signedIn, id }, false, token);
      }),
    forget: (signedIn: boolean) => inOrder(() => forgetNow(ctx, signedIn)),
  };
}
