import { z } from 'zod';
import { englishFullName, englishText } from '../content-rules.js';

export const COUNTRIES = ['uae', 'france', 'uk'] as const;
export type TrainerCountry = (typeof COUNTRIES)[number];

// A name is written in one script only, so Arabic cannot hide in an English name or the reverse.
const LATIN_NAME = /^[\p{Script=Latin}\p{M}'’ -]+$/u;
// A horse's name: the letters of a public horse (content-api.md, section 6).
const HORSE_LETTERS = /^[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF' .-]+$/;

const fullName = englishFullName.refine(
  (name) => LATIN_NAME.test(name),
  'Write the name in English letters',
);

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
  country: z.enum(COUNTRIES),
  knownFor: optional(knownFor),
  bioEn: optional(englishText({ max: 240 })),
  photoAltEn: optional(englishText({ max: 300 })),
};

// The admin writes English only; the server adds the Arabic when it saves (decision 0105).
export const createTrainerSchema = z.strictObject(fields);
export type CreateTrainer = z.infer<typeof createTrainerSchema>;

export const editTrainerSchema = z.strictObject({
  ...fields,
  expectedVersion: version,
});
export type EditTrainer = z.infer<typeof editTrainerSchema>;

// What is stored: the English the admin wrote and the Arabic the server made from it.
export type TranslatedTrainer = Pick<CreateTrainer, 'fullName' | 'country'> &
  Partial<CreateTrainer> & {
    fullNameAr: string;
    bioAr?: string;
    photoAltAr?: string;
  };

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
