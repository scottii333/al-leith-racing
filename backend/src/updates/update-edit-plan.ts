// A file in the edited list is either one the update already has, or a new one that was checked first.
export type EditedFile =
  | { id: string }
  | {
      key: string;
      kind: 'photo' | 'video';
      seconds?: number | undefined;
    };

export type StoredMedia = {
  id: string;
  mediaKey: string;
  posterKey: string | null;
  kind: string;
  seconds: number | null;
};

export type PlannedFile = {
  id?: string;
  position: number;
  mediaKey: string;
  kind: string;
  seconds: number | null;
  posterKey: string | null;
};

// The rows the update will hold, in order. A kept file keeps its id, so the phone's links to it stay valid.
export function planMedia(
  stored: StoredMedia[],
  wanted: EditedFile[],
): PlannedFile[] | undefined {
  const byId = new Map(stored.map((file) => [file.id, file]));
  const seen = new Set<string>();
  const rows: PlannedFile[] = [];
  for (const [index, item] of wanted.entries()) {
    const position = index + 1;
    if ('key' in item) {
      const seconds = item.kind === 'video' ? (item.seconds ?? null) : null;
      rows.push({
        position,
        mediaKey: item.key,
        kind: item.kind,
        seconds,
        posterKey: null,
      });
      continue;
    }
    const kept = byId.get(item.id);
    if (!kept || seen.has(item.id)) return undefined;
    seen.add(item.id);
    rows.push({
      id: kept.id,
      position,
      mediaKey: kept.mediaKey,
      kind: kept.kind,
      seconds: kept.seconds,
      posterKey: kept.posterKey,
    });
  }
  return rows;
}

// Same files in the same order means the files did not change.
export function sameFiles(
  stored: { id: string }[],
  wanted: EditedFile[],
): boolean {
  return (
    stored.length === wanted.length &&
    stored.every((file, index) => {
      const item = wanted[index]!;
      return 'id' in item && item.id === file.id;
    })
  );
}
