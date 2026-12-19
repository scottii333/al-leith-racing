import { planMedia, sameFiles, type StoredMedia } from './update-edit-plan.js';

const file = (id: string, kind = 'photo'): StoredMedia => ({
  id,
  mediaKey: `updates/t/${id}.jpg`,
  posterKey: null,
  kind,
  seconds: kind === 'video' ? 7 : null,
});
const stored = [file('a'), file('b'), file('c')];

describe('planMedia', () => {
  it('numbers the final list 1..n in the given order and keeps the ids of kept files', () => {
    const rows = planMedia(stored, [{ id: 'c' }, { id: 'a' }])!;
    expect(rows.map((r) => [r.id, r.position])).toEqual([
      ['c', 1],
      ['a', 2],
    ]);
  });

  it('adds a new file with no id, and a length only for a video', () => {
    const rows = planMedia(stored, [
      { id: 'b' },
      { key: 'updates/t/n.mp4', kind: 'video', seconds: 12 },
      { key: 'updates/t/m.jpg', kind: 'photo', seconds: 12 },
    ])!;
    expect(rows[1]).toMatchObject({ position: 2, seconds: 12 });
    expect(rows[1]).not.toHaveProperty('id');
    expect(rows[2]).toMatchObject({ position: 3, seconds: null });
  });

  it('refuses a file that is not in this update and a file listed twice', () => {
    expect(planMedia(stored, [{ id: 'z' }])).toBeUndefined();
    expect(planMedia(stored, [{ id: 'a' }, { id: 'a' }])).toBeUndefined();
  });
});

describe('sameFiles', () => {
  it('is true only for the same files in the same order', () => {
    expect(sameFiles(stored, [{ id: 'a' }, { id: 'b' }, { id: 'c' }])).toBe(
      true,
    );
    expect(sameFiles(stored, [{ id: 'b' }, { id: 'a' }, { id: 'c' }])).toBe(
      false,
    );
    expect(sameFiles(stored, [{ id: 'a' }, { id: 'b' }])).toBe(false);
    expect(sameFiles([file('a')], [{ key: 'k', kind: 'photo' }])).toBe(false);
  });
});
