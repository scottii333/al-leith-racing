import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  ACCOUNT_FOLDERS,
  MEDIA_FOLDERS,
  PUBLIC_CONTENT_FOLDERS,
} from '../lib/stacks/api-stack.js';

const backendFile = (path: string) =>
  readFileSync(
    fileURLToPath(new URL(`../../backend/src/${path}`, import.meta.url)),
    'utf8',
  );

// Reads the folders the server really writes to, so the policy and the code cannot drift apart again.
function foldersTheBackendWrites(): string[] {
  const photoRules = backendFile('photos/photo-rules.ts');
  const table = /FOLDER_PATH[^=]*=\s*\{([^}]*)\}/.exec(photoRules)?.[1] ?? '';
  const photoFolders = [...table.matchAll(/:\s*'([^']+)'/g)].map((m) => m[1]!);
  const updates = /mediaKeyPrefix[^`]*`([a-z-]+)\/\$\{/.exec(
    backendFile('updates/media-rules.ts'),
  )?.[1];
  return [...photoFolders, updates ?? ''];
}

describe('media folders of the server role', () => {
  it('reads six folders from the backend code', () => {
    expect(foldersTheBackendWrites().sort()).toEqual([
      'content/trainers',
      'content/wins',
      'content/wins-news',
      'horses',
      'profiles',
      'updates',
    ]);
  });

  it('allows exactly the folders the backend writes, no more and no fewer', () => {
    expect([...MEDIA_FOLDERS].sort()).toEqual(foldersTheBackendWrites().sort());
  });

  it('keeps delete for members folders only, never the public content', () => {
    expect([...ACCOUNT_FOLDERS].sort()).toEqual([
      'horses',
      'profiles',
      'updates',
    ]);
    for (const folder of PUBLIC_CONTENT_FOLDERS) {
      expect(folder.startsWith('content/')).toBe(true);
    }
  });
});
