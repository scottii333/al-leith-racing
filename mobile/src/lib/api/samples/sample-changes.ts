import { type ContentWrite, writeContent } from '@/lib/api/admin-content-write';
import type { ApiRequest } from '@/lib/api/client';
import type { PhotoOwner } from '@/lib/api/photo';
import { changePhoto } from '@/lib/change-photo';

import type { sampleBook } from './sample-book';

type Book = ReturnType<typeof sampleBook>;
type Write = (path: string, request: ApiRequest) => Promise<ContentWrite>;

export const NEW_PHOTO = { uri: 'file:///new.jpg', width: 40, height: 30, bytes: 1000 };

/** Sets a photo, takes it away, and gives what our server answered to the first. */
export async function photoOf({ ask }: Book, name: string, owner: PhotoOwner) {
  const parts = { upload: () => Promise.resolve(true), sizeOf: () => undefined };
  const set = await ask([`ask where to send ${name}`, `set ${name}`], ({ call }) =>
    changePhoto(owner, { kind: 'set', photo: NEW_PHOTO }, { ...parts, call }),
  );
  const gone = await ask(`remove ${name}`, ({ call }) =>
    changePhoto(owner, { kind: 'remove' }, { ...parts, call }),
  );
  expect(gone).toBe('removed');
  return set;
}

/** One change of the public content, sent as `useContentWrite` sends it. */
export const contentChange = <T>({ ask }: Book, name: string, work: (write: Write) => Promise<T>) =>
  ask(name, ({ call }) => work((path, request) => writeContent(path, request, call)));
