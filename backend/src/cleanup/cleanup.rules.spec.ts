import { randomUUID } from 'node:crypto';
import { PHOTO_KEY } from '../photos/photo-rules.js';
import { isMediaKey, mediaKeyPrefix } from '../updates/media-rules.js';
import {
  BRING_BACK_DAYS,
  daysBefore,
  MAX_FILES,
  MIN_FILE_AGE_DAYS,
  planFiles,
  reportLine,
  type FilePointer,
} from './cleanup.rules.js';

const NOW = new Date('2026-12-24T23:40:00Z');
const ago = (days: number) => daysBefore(NOW, days);
const key = (folder = 'updates', ext = 'jpg') =>
  `${folder}/${randomUUID()}/${randomUUID()}.${ext}`;
const file = (name: string, days = 40) => ({
  key: name,
  uploadedAt: ago(days),
});
const pointer = (name: string, removedAt: Date | null = null): FilePointer => ({
  key: name,
  removedAt,
});
// A database that names at least one file, so the guard against an empty one stays out of the way.
const other = pointer(key());
const names = ({ removed, unused }: ReturnType<typeof planFiles>) => [
  ...removed,
  ...unused,
];
const plan = (
  files: ReturnType<typeof file>[],
  pointers: FilePointer[] = [other],
) => planFiles(files, pointers, NOW);

describe('planFiles', () => {
  it('keeps every file a row still names, however old', () => {
    const name = key();
    expect(names(plan([file(name, 900)], [pointer(name)]))).toEqual([]);
  });

  it('lets a file go that no row names', () => {
    const name = key();
    expect(plan([file(name)])).toMatchObject({ unused: [name], removed: [] });
  });

  it('keeps a file that no row names while it may belong to a post being written', () => {
    const young = key();
    const old = key();
    expect(
      plan([
        file(young, MIN_FILE_AGE_DAYS - 0.01),
        file(old, MIN_FILE_AGE_DAYS),
      ]).unused,
    ).toEqual([old]);
  });

  it('keeps the file of something removed as long as it can be brought back', () => {
    const recent = key();
    const old = key();
    const result = plan(
      [file(recent), file(old)],
      [
        pointer(recent, ago(BRING_BACK_DAYS - 0.01)),
        pointer(old, ago(BRING_BACK_DAYS)),
      ],
    );
    expect(result).toMatchObject({ removed: [old], unused: [] });
  });

  it('lets nothing go from the folder of a trainer with an open report, and only from theirs', () => {
    const trainer = randomUUID();
    const editedOut = `updates/${trainer}/${randomUUID()}.jpg`;
    const ofRemoved = `updates/${trainer}/${randomUUID()}.jpg`;
    const elsewhere = key();
    const files = [editedOut, ofRemoved, elsewhere].map((name) => file(name));
    const pointers = [other, pointer(ofRemoved, ago(BRING_BACK_DAYS))];
    expect(
      planFiles(files, pointers, NOW, [mediaKeyPrefix(trainer)]),
    ).toMatchObject({ removed: [], unused: [elsewhere] });
    expect(names(planFiles(files, pointers, NOW))).toEqual(
      expect.arrayContaining([editedOut, ofRemoved]),
    );
  });

  it('keeps a file two rows name while one of them still needs it', () => {
    const name = key();
    expect(
      names(plan([file(name)], [pointer(name, ago(90)), pointer(name)])),
    ).toEqual([]);
  });

  it('takes the oldest first and never more than the limit', () => {
    const files = Array.from({ length: MAX_FILES + 5 }, (_, i) =>
      file(key(), 10 + i),
    );
    const result = plan(files);
    expect(result.unused).toHaveLength(MAX_FILES);
    expect(result.waiting).toBe(5);
    expect(result.unused[0]).toBe(files.at(-1)!.key);
    expect(result.unused).not.toContain(files[0]!.key);
  });

  it('lets nothing go when the database names no file at all', () => {
    expect(plan([file(key()), file(key())], [])).toMatchObject({
      seen: 2,
      removed: [],
      unused: [],
    });
  });

  it('leaves a name our server never makes alone, and counts it', () => {
    const odd = [
      'updates/readme.txt',
      `updates/${randomUUID()}/${randomUUID()}.exe`,
      `horses/${randomUUID()}/copy of photo.jpg`,
      `${key()}.bak`,
    ];
    expect(plan(odd.map((name) => file(name)))).toMatchObject({
      unused: [],
      unknown: odd.length,
    });
  });

  it('counts unused public photos and never lets one go', () => {
    const result = plan([
      file(key('content/trainers')),
      file(key('content/wins-news')),
    ]);
    expect(result).toMatchObject({ unused: [], seen: 0, unusedPublic: 2 });
  });

  it('knows every name our server gives a file of a member', () => {
    const made = [
      ...['jpg', 'png', 'heic', 'mp4', 'mov'].map((ext) => key('updates', ext)),
      ...['jpg', 'png', 'heic'].flatMap((ext) => [
        key('horses', ext),
        key('profiles', ext),
      ]),
    ];
    // The same names the posting and photo rules accept.
    expect(made.every((name) => isMediaKey(name) || PHOTO_KEY.test(name))).toBe(
      true,
    );
    expect(plan(made.map((name) => file(name))).unused.sort()).toEqual(
      made.sort(),
    );
  });
});

describe('reportLine', () => {
  const counts = {
    deletes: false,
    seen: 340,
    removed: 3,
    unused: 2,
    waiting: 1,
    unknown: 4,
    unusedPublic: 6,
    notifications: 7,
    visitorPhones: 8,
  };

  it.each([true, false])(
    'is one line that starts with the words the alarm looks for (deletes: %s)',
    (deletes) => {
      const line = reportLine({ ...counts, deletes });
      expect(line.startsWith('Clean-up finished')).toBe(true);
      expect(line).not.toContain('\n');
    },
  );

  it('says that nothing was deleted, with every count', () => {
    const line = reportLine(counts);
    expect(line).toContain('nothing was deleted');
    expect(line).toContain('Would be deleted: 5 files (3 of things removed');
    for (const count of [340, 2, 1, 4, 6, 7, 8])
      expect(line).toMatch(new RegExp(`\\b${count}\\b`));
  });

  it('says what was deleted when the run may delete', () => {
    const line = reportLine({ ...counts, deletes: true });
    expect(line).toContain('Deleted: 5 files (3 of things removed');
    expect(line).not.toContain('nothing was deleted');
  });
});
