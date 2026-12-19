import type { TrainerRow } from './trainers-admin.repository.js';
import type { CreateTrainer } from './trainers-admin.schemas.js';

// A box left out is the same as an empty one.
type Words = Pick<CreateTrainer, 'fullName' | 'fullNameAr' | 'country'> &
  Partial<CreateTrainer>;

// The words an edit can change, in the order the admin record names them.
export const EDITABLE = [
  'fullName',
  'fullNameAr',
  'country',
  'knownFor',
  'bioEn',
  'bioAr',
  'photoAltEn',
  'photoAltAr',
] as const;

// Names only, never the words, so the record keeps nothing anyone wrote (decision 0066).
export function changedFields(row: TrainerRow, input: Words): string[] {
  return EDITABLE.filter((key) => (input[key] ?? null) !== row[key]);
}

// Every box is saved as null when it is empty, so a cleared box really clears.
export function editableValues(input: Words) {
  return {
    fullName: input.fullName,
    fullNameAr: input.fullNameAr,
    country: input.country,
    knownFor: input.knownFor ?? null,
    bioEn: input.bioEn ?? null,
    bioAr: input.bioAr ?? null,
    photoAltEn: input.photoAltEn ?? null,
    photoAltAr: input.photoAltAr ?? null,
  };
}

// The admin's view of a trainer (content-api.md, section 4). The stored file name never goes out, only a short-lived link.
export function trainerItem(
  { photoKey: _photoKey, deletedAt, updatedAt, ...row }: TrainerRow,
  horseIds: string[],
  photoUrl: string | null,
) {
  return {
    ...row,
    photoUrl,
    horseIds,
    hidden: deletedAt !== null,
    updatedAt: updatedAt.toISOString(),
  };
}
