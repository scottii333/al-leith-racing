import { type ContentWrite, useContentWrite } from '@/lib/api/admin-content-write';
import { readAdminWin } from '@/lib/api/admin-content-wins';

export const WINS_PATH = '/admin/content/wins';
const winPath = (id: string) => `${WINS_PATH}/${encodeURIComponent(id)}`;

type Write = (
  path: string,
  request: { post?: unknown; patch?: unknown; remove?: true },
) => Promise<ContentWrite>;

/** What our server accepts for a win (contract section 5): every editable box, empty ones as null. */
export type WinBody = Record<string, unknown>;

/** The sends of the Wins screens, each saying how it ended. Our server checks every box and the version again. */
export function winWrites(write: Write) {
  return {
    /** A new win; when its race is recent, our server tells every member about it (spec R40). */
    create: (body: WinBody) => write(WINS_PATH, { post: body }),
    /** The whole win again with the version the admin saw. */
    update: (id: string, body: WinBody, expectedVersion: number) =>
      write(winPath(id), { patch: { ...body, expectedVersion } }),
    hide: (id: string) => write(winPath(id), { remove: true }),
    restore: (id: string) => write(`${winPath(id)}/restore`, { post: {} }),
  };
}

/** The saved win inside a create answer, or nothing when it cannot be read. */
export function winOfAnswer(result: ContentWrite) {
  return result.ok ? readAdminWin(result.data) : undefined;
}

/** The Wins sends, with the lists asked again after each one (`useContentWrite`). */
export function useWinWrites() {
  return winWrites(useContentWrite());
}
