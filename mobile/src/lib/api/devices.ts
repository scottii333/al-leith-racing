import type { ApiAnswer, ApiRequest } from '@/lib/api/client';
import { installKey } from '@/lib/api/install-key';
import { callApi } from '@/lib/api/our-api';
import { callVisitor } from '@/lib/api/public-api';
import type { VisitorAnswer } from '@/lib/api/visitor-client';

/** Apple's push address of a phone: 64 to 200 hexadecimal characters, as our server checks it too. */
const APPLE_ADDRESS = /^[0-9a-fA-F]{64,200}$/;

export type PhoneLanguage = 'en' | 'ar';

type MemberCall = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;
type VisitorCall = (path: string, body: unknown) => Promise<VisitorAnswer>;

/** How a call reaches our server: with the member's pass, or with none for a phone with no account. */
export type DeviceCalls = {
  member: MemberCall;
  visitor: VisitorCall;
  installKey: () => Promise<string | undefined>;
};

const LIVE_CALLS: DeviceCalls = { member: callApi, visitor: callVisitor, installKey };

/** True when our server accepted the message. A junk address is never sent. */
async function send(
  path: string,
  body: object,
  signedIn: boolean,
  calls: DeviceCalls,
): Promise<boolean> {
  const key = await calls.installKey();
  const sent = key ? { ...body, installKey: key } : body;
  const answer = signedIn
    ? await calls.member(path, { post: sent })
    : await calls.visitor(path, sent);
  return answer.ok;
}

/**
 * Tells our server this iPhone's push address and language (`POST /devices`). Signed in, the phone
 * belongs to the person; with no account it only gets new wins (R10).
 */
export function registerPhone(
  phone: { pushToken: string; language: PhoneLanguage },
  signedIn: boolean,
  calls: DeviceCalls = LIVE_CALLS,
): Promise<boolean> {
  if (!APPLE_ADDRESS.test(phone.pushToken)) return Promise.resolve(false);
  return send('/devices', { platform: 'ios', ...phone }, signedIn, calls);
}

/** Tells our server to forget this phone (`POST /devices/unregister`), before the person signs out. */
export function unregisterPhone(
  pushToken: string,
  signedIn: boolean,
  calls: DeviceCalls = LIVE_CALLS,
): Promise<boolean> {
  if (!APPLE_ADDRESS.test(pushToken)) return Promise.resolve(false);
  return send('/devices/unregister', { pushToken }, signedIn, calls);
}
