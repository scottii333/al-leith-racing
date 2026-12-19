import { createHash, timingSafeEqual } from 'node:crypto';

// Only what is used here, written out because Nest 12 does not ship Express's types.
interface Request {
  path: string;
  socket: { remoteAddress?: string };
  header(name: string): string | undefined;
}
interface Response {
  status(code: number): { json(body: unknown): void };
}
type NextFunction = () => void;

export const ORIGIN_SECRET_HEADER = 'x-origin-secret';

// Compares fixed-length digests, so neither the content nor the length of a guess shows in the time it takes.
function sameSecret(sent: string, expected: string) {
  const digest = (text: string) => createHash('sha256').update(text).digest();
  return timingSafeEqual(digest(sent), digest(expected));
}

// ECS asks /health from inside the container, which never passes through the gateway.
function isOwnHealthCheck(request: Request) {
  const from = request.socket.remoteAddress ?? '';
  return (
    request.path === '/health' &&
    ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(from)
  );
}

// Only API Gateway (which adds the header) may reach the server; a task address found some other way gets a bare 403 (OWASP API8, API9).
export function requireOriginSecret(secret: string) {
  return (request: Request, response: Response, next: NextFunction) => {
    const sent = request.header(ORIGIN_SECRET_HEADER);
    if (isOwnHealthCheck(request) || (sent && sameSecret(sent, secret)))
      return next();
    response.status(403).json({ statusCode: 403, message: 'Forbidden' });
  };
}
