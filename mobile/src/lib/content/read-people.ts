import { text } from '@/lib/api/read';
import { countOf, idOf, linkOf, pairOf, rowOf, slugOf, type Row } from '@/lib/content/read-fields';
import {
  BRED_IN,
  CONTENT_COUNTRIES,
  type ContentHorse,
  type ContentTrainer,
} from '@/lib/content/types';

const ids = (value: unknown): string[] =>
  Array.isArray(value) ? value.map(idOf).filter((id) => id !== undefined) : [];

function trainerWords(row: Row) {
  const bio = pairOf(row, 'bio');
  const alt = pairOf(row, 'photoAlt');
  return {
    bioEn: bio?.en,
    bioAr: bio?.ar,
    photoAltEn: alt?.en,
    photoAltAr: alt?.ar,
  };
}

/** One trainer, or nothing when a needed part is wrong, so one bad row never blanks the Team page. */
export function readTrainer(value: unknown): ContentTrainer | undefined {
  const row = rowOf(value);
  const country = CONTENT_COUNTRIES.find((known) => known === row.country);
  const id = idOf(row.id);
  const slug = slugOf(row.slug);
  const fullName = text(row.fullName);
  const fullNameAr = text(row.fullNameAr);
  const position = countOf(row.position, 1, 1000);
  if (!country || !id || !slug || !fullName || !fullNameAr || !position) return undefined;
  return {
    id,
    slug,
    fullName,
    fullNameAr,
    country,
    knownFor: text(row.knownFor),
    ...trainerWords(row),
    photoUrl: linkOf(row.photoUrl),
    position,
    horseIds: ids(row.horseIds),
  };
}

/** One horse, or nothing when a needed part is wrong. An unknown "bred in" code is left empty. */
export function readHorse(value: unknown): ContentHorse | undefined {
  const row = rowOf(value);
  const id = idOf(row.id);
  const slug = slugOf(row.slug);
  const name = text(row.name);
  if (!id || !slug || !name) return undefined;
  return { id, slug, name, bredIn: BRED_IN.find((known) => known === row.bredIn) };
}
