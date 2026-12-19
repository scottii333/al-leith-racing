import { z } from 'zod';
import {
  BOTH_LANGUAGES,
  arabicText,
  bothOrNeither,
  englishFullName,
  englishText,
} from '../content-rules.js';
import { fullNameSchema } from '../../profiles/profiles.schemas.js';

export const COUNTRIES = ['uae', 'france', 'uk'] as const;
export type TrainerCountry = (typeof COUNTRIES)[number];

// A name is written in one script only, so Arabic cannot hide in an English name or the reverse.
const LATIN_NAME = /^[\p{Script=Latin}\p{M}'’ -]+$/u;
const ARABIC_NAME = /^[\p{Script=Arabic}\p{M}'’ -]+$/u;
// A horse's name: the letters of a public horse (content-api.md, section 6).
const HORSE_LETTERS = /^[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF' .-]+$/;

const fullName = englishFullName.refine(
  (name) => LATIN_NAME.test(name),
  'Write the name in English letters',
);
const fullNameAr = fullNameSchema
  .pipe(arabicText({ max: 80 }))
  .refine((name) => ARABIC_NAME.test(name), 'Write the name in Arabic letters');

// In a request an empty box is left out or null, both meaning empty; a blank string is refused.
const optional = <T extends z.ZodType>(schema: T) =>
  schema.nullish().transform((value) => value ?? undefined);

const knownFor = englishText({ max: 30 }).refine(
  (name) => HORSE_LETTERS.test(name),
  'Use letters only',
);

const version = z.number().int().min(1).max(2_147_483_647);

const fields = {
  fullName,
  fullNameAr,
  country: z.enum(COUNTRIES),
  knownFor: optional(knownFor),
  bioEn: optional(englishText({ max: 240 })),
  bioAr: optional(arabicText({ max: 240 })),
  photoAltEn: optional(englishText({ max: 300 })),
  photoAltAr: optional(arabicText({ max: 300 })),
};

// R16: a pair is given in both languages or in neither.
const pairs = <T extends z.ZodType<Record<string, unknown>>>(schema: T) =>
  schema
    .refine(bothOrNeither('bioEn', 'bioAr'), {
      path: ['bioAr'],
      message: BOTH_LANGUAGES,
    })
    .refine(bothOrNeither('photoAltEn', 'photoAltAr'), {
      path: ['photoAltAr'],
      message: BOTH_LANGUAGES,
    });

export const createTrainerSchema = pairs(z.strictObject(fields));
export type CreateTrainer = z.infer<typeof createTrainerSchema>;

export const editTrainerSchema = pairs(
  z.strictObject({ ...fields, expectedVersion: version }),
);
export type EditTrainer = z.infer<typeof editTrainerSchema>;

// The ids are the whole list of the country, each once; whether they are exactly the shown trainers is checked against the database.
export const orderTrainersSchema = z.strictObject({
  country: z.enum(COUNTRIES),
  ids: z
    .array(z.uuid())
    .max(200)
    .refine((ids) => new Set(ids).size === ids.length, 'Each trainer once'),
});
export type OrderTrainers = z.infer<typeof orderTrainersSchema>;

export const MAX_TRAINER_HORSES = 60;

export const trainerHorsesSchema = z.strictObject({
  horseIds: z
    .array(z.uuid())
    .max(MAX_TRAINER_HORSES)
    .refine((ids) => new Set(ids).size === ids.length, 'Each horse once'),
  expectedVersion: version,
});
export type TrainerHorses = z.infer<typeof trainerHorsesSchema>;

// The most trainers there can be, hidden ones included, so a wrong script cannot fill the table (content-api.md, section 5).
export const MAX_TRAINERS = 200;
