import { z } from 'zod';
import { slugBase } from '../slug.js';
import { NAME_LETTERS } from '../../horses/horses.schemas.js';

// The contract (content-api.md, section 6): a public horse is a name and where it was bred, never a photo.
export const MAX_CONTENT_HORSES = 500;
const BRED_IN = ['AE', 'FR', 'GB', 'IRE', 'USA', 'CHI'] as const;

// Letters only, so no hidden or direction-changing character can get in; the slug needs at least one letter or digit.
const horseName = z
  .string()
  .transform((name) => name.normalize('NFC').trim().replace(/\s+/g, ' '))
  .pipe(
    z
      .string()
      .min(1)
      .max(30)
      .regex(NAME_LETTERS, 'Use letters only')
      .refine((name) => slugBase(name, '') !== '', 'Use letters only'),
  );

// Empty is null: the box may be left out or sent as null, both clear it.
const bredIn = z
  .enum(BRED_IN)
  .nullish()
  .transform((value) => value ?? null);

const fields = { name: horseName, bredIn };

export const createContentHorseSchema = z.strictObject(fields);
export const updateContentHorseSchema = z.strictObject({
  ...fields,
  expectedVersion: z.number().int().min(1).max(2_147_483_647),
});

export type CreateContentHorse = z.output<typeof createContentHorseSchema>;
export type UpdateContentHorse = z.output<typeof updateContentHorseSchema>;

// An id that is not a UUID answers 404 like an unknown one, so the schema is not used on the address.
export const isUuid = (value: string) => z.uuid().safeParse(value).success;
