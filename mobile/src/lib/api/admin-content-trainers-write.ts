import { type ContentWrite, useContentWrite } from '@/lib/api/admin-content-write';
import type { ApiRequest } from '@/lib/api/client';
import {
  type ContentTrainer,
  readTrainer,
  type TrainerCountry,
} from '@/lib/api/admin-content-trainers';

type Write = (path: string, request: ApiRequest) => Promise<ContentWrite>;

const BASE = '/admin/content/trainers';
const at = (id: string, tail = '') => `${BASE}/${encodeURIComponent(id)}${tail}`;

/** The boxes of a trainer as they are saved: trimmed, and left out when empty. */
export type TrainerFields = {
  fullName: string;
  fullNameAr: string;
  country: TrainerCountry;
  knownFor?: string;
  bioEn?: string;
  bioAr?: string;
  photoAltEn?: string;
  photoAltAr?: string;
};

/** The body our server takes (contract section 5): every box, an empty one as `null`, nothing else. */
export function trainerBody(fields: TrainerFields) {
  return {
    fullName: fields.fullName,
    fullNameAr: fields.fullNameAr,
    country: fields.country,
    knownFor: fields.knownFor ?? null,
    bioEn: fields.bioEn ?? null,
    bioAr: fields.bioAr ?? null,
    photoAltEn: fields.photoAltEn ?? null,
    photoAltAr: fields.photoAltAr ?? null,
  };
}

/** The saved trainer inside a good answer, or nothing when the answer was not one (a hide has none). */
export function savedTrainer(result: ContentWrite): ContentTrainer | undefined {
  return result.ok ? readTrainer(result.data) : undefined;
}

/** Every change to the Team's trainers, each one request; the server checks it all again. */
export function trainerWrites(write: Write) {
  return {
    create: (fields: TrainerFields) => write(BASE, { post: trainerBody(fields) }),
    edit: (id: string, fields: TrainerFields, expectedVersion: number) =>
      write(at(id), { patch: { ...trainerBody(fields), expectedVersion } }),
    setHorses: (id: string, horseIds: readonly string[], expectedVersion: number) =>
      write(at(id, '/horses'), { put: { horseIds, expectedVersion } }),
    hide: (id: string) => write(at(id), { remove: true }),
    restore: (id: string) => write(at(id, '/restore'), { post: {} }),
    reorder: (country: TrainerCountry, ids: readonly string[]) =>
      write(`${BASE}/order`, { put: { country, ids } }),
  };
}

/** The trainer changes, which ask the admin's lists and the public screens again after each one. */
export function useTrainerWrites() {
  return trainerWrites(useContentWrite());
}
