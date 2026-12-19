import { changedFields, editableValues, trainerItem } from './trainer-item.js';
import type { TrainerRow } from './trainers-admin.repository.js';

const row: TrainerRow = {
  id: 'a',
  slug: 'karl-burke',
  fullName: 'Karl Burke',
  fullNameAr: 'كارل بيرك',
  country: 'uk',
  knownFor: null,
  bioEn: null,
  bioAr: null,
  photoKey: 'content/trainers/a/b.jpg',
  photoAltEn: null,
  photoAltAr: null,
  position: 2,
  version: 4,
  updatedAt: new Date('2026-12-20T09:14:02.511Z'),
  deletedAt: null,
};
const same = {
  fullName: 'Karl Burke',
  fullNameAr: 'كارل بيرك',
  country: 'uk' as const,
};

describe("A trainer's admin record line and answer", () => {
  it('names only the fields that really changed', () => {
    expect(changedFields(row, same)).toEqual([]);
    expect(
      changedFields(row, {
        ...same,
        knownFor: 'Miss Yechance',
        bioEn: 'x',
        bioAr: 'y',
      }),
    ).toEqual(['knownFor', 'bioEn', 'bioAr']);
    expect(changedFields({ ...row, knownFor: 'A' }, same)).toEqual([
      'knownFor',
    ]);
  });

  it('never carries the words themselves', () => {
    const fields = changedFields(row, {
      ...same,
      bioEn: 'Secret words',
      bioAr: 'كلمات',
    });
    expect(JSON.stringify(fields)).not.toContain('Secret');
  });

  it('turns an empty box into null, so a cleared box really clears', () => {
    expect(editableValues(same)).toMatchObject({
      knownFor: null,
      bioEn: null,
      photoAltAr: null,
    });
  });

  it('shows the answer with every key, a link and no stored file name', () => {
    const item = trainerItem(row, ['h1'], 'https://media/x?sig');
    expect(item).toMatchObject({
      hidden: false,
      version: 4,
      updatedAt: '2026-12-20T09:14:02.511Z',
      photoUrl: 'https://media/x?sig',
      horseIds: ['h1'],
    });
    expect(item).not.toHaveProperty('photoKey');
    expect(item).not.toHaveProperty('deletedAt');
    expect(
      trainerItem({ ...row, deletedAt: new Date() }, [], null).hidden,
    ).toBe(true);
  });
});
