import { isIP } from 'node:net';
import type { IncomingMessage, ServerResponse } from 'node:http';

/**
 * The caller's address from the `Forwarded` header. Only the last entry counts: the gateway adds it,
 * while anything before it was written by the caller.
 */
export function addressFromForwarded(
  header: string | undefined,
): string | undefined {
  const last = header?.split(',').at(-1);
  const value = /(?:^|;)\s*for="?([^";\s]+)/i.exec(last ?? '')?.[1];
  if (!value) return undefined;
  // An IPv6 address comes in brackets, and an IPv4 one may carry its port.
  const address = value.startsWith('[')
    ? value.slice(1, value.indexOf(']'))
    : isIP(value)
      ? value
      : (value.split(':')[0] ?? '');
  return isIP(address) ? address : undefined;
}

/** API Gateway names the visitor in `Forwarded`, which Express does not read, so it is copied to the header it does. */
export function readForwardedHeader(
  req: IncomingMessage,
  _res: ServerResponse,
  next: () => void,
) {
  const address = addressFromForwarded(req.headers.forwarded);
  if (address) req.headers['x-forwarded-for'] = address;
  next();
}
