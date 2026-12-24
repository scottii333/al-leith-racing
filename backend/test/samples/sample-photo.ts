import type { SampleServer } from './sample-server.js';

// Every photo is the same three calls: ask for a link, set it, take it away.
export async function takePhoto(
  { take, storage }: SampleServer,
  by: string,
  name: string,
  path: `/${string}`,
) {
  const file = { contentType: 'image/jpeg', bytes: 1000 };
  const link = await take(`ask where to send ${name}`, `POST ${path}/upload`, {
    by,
    body: file,
    status: 201,
  });
  storage.files.set(link.key, file);
  await take(`set ${name}`, `PUT ${path}`, { by, body: { key: link.key } });
  await take(`remove ${name}`, `DELETE ${path}`, { by, status: 204 });
}
