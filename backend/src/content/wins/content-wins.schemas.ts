import { z } from 'zod';
import { uaeToday } from '../../common/uae-date.js';
import { fullNameSchema } from '../../profiles/profiles.schemas.js';
import { englishFullName, englishText, plainText } from '../content-rules.js';

// An empty box may be left out or sent as null; both mean empty, and the answer always says null (contract, section 2).
const optional = <T extends z.ZodType>(schema: T) =>
  schema.nullish().transform((value) => value ?? null);

// English must hold Latin letters; Arabic only follows the shared plain-text rules, since some real Arabic names are written in Latin.
const en = (max: number, multiline = false) => englishText({ max, multiline });
const ar = (max: number, multiline = false) => plainText({ max, multiline });
// A report has paragraphs but never a run of empty lines.
const paragraphs = <T extends z.ZodType<string>>(schema: T) =>
  schema.refine((text) => !/\n{3,}/.test(text), 'Not allowed here');
const arabicName = fullNameSchema.pipe(plainText({ max: 80 }));

const FIRST_RACE_DATE = '2000-01-01';

// The editable fields of a win (docs/content-api.md, section 5). Slug, position and photos never come in a body.
const winFields = {
  horseId: z.uuid(),
  trainerIds: z
    .array(z.uuid())
    .max(5)
    .default([])
    .refine((ids) => new Set(ids).size === ids.length, 'Each trainer once'),
  otherTrainerEn: optional(englishFullName),
  otherTrainerAr: optional(arabicName),
  raceDate: z.iso
    .date()
    .refine((date) => date >= FIRST_RACE_DATE, 'Too early for a race')
    .refine((date) => date <= uaeToday(), 'A win cannot be in the future'),
  country: z.enum(['uae', 'uk', 'france', 'morocco']),
  grade: optional(z.enum(['G1', 'G2', 'G3'])),
  surface: optional(z.enum(['turf', 'dirt', 'all_weather'])),
  goingEn: optional(en(40)),
  goingAr: optional(ar(40)),
  winningTime: optional(
    z
      .string()
      .regex(/^([0-9]:)?[0-5]?[0-9]\.[0-9]{1,2}$/, 'Write it like 1:12.90'),
  ),
  odds: optional(plainText({ max: 20 })),
  raceNameEn: en(120),
  raceNameAr: ar(120),
  racecourseEn: en(80),
  racecourseAr: ar(80),
  categoryEn: en(80),
  categoryAr: ar(80),
  distanceEn: optional(en(40)),
  distanceAr: optional(ar(40)),
  jockeyEn: optional(en(80)),
  jockeyAr: optional(ar(80)),
  marginEn: optional(en(40)),
  marginAr: optional(ar(40)),
  fieldSize: optional(z.number().int().min(2).max(40)),
  prizeAed: optional(z.number().int().min(0).max(2_000_000_000)),
  reportEn: optional(paragraphs(en(2000, true))),
  reportAr: optional(paragraphs(ar(2000, true))),
  photoAltEn: optional(en(300)),
  photoAltAr: optional(ar(300)),
  photoFocusX: optional(z.number().int().min(0).max(100)),
  newsPhotoAltEn: optional(en(300)),
  newsPhotoAltAr: optional(ar(300)),
};

// R16: a pair of words is given in both languages or in neither. The database repeats it as a check.
const PAIRS = [
  ['otherTrainerEn', 'otherTrainerAr'],
  ['goingEn', 'goingAr'],
  ['distanceEn', 'distanceAr'],
  ['jockeyEn', 'jockeyAr'],
  ['marginEn', 'marginAr'],
  ['reportEn', 'reportAr'],
  ['photoAltEn', 'photoAltAr'],
  ['newsPhotoAltEn', 'newsPhotoAltAr'],
] as const;

function withRules<T extends z.ZodType<WinFieldValues>>(schema: T) {
  return schema.superRefine((win, ctx) => {
    for (const [en, ar] of PAIRS) {
      if ((win[en] === null) !== (win[ar] === null))
        ctx.addIssue({
          code: 'custom',
          path: [win[en] === null ? en : ar],
          message: 'Give it in both languages',
        });
    }
    if (win.otherTrainerEn !== null && win.trainerIds.length > 0)
      ctx.addIssue({
        code: 'custom',
        path: ['otherTrainerEn'],
        message: 'Choose a team trainer or write another one, not both',
      });
  });
}

const winObject = z.strictObject(winFields);
type WinFieldValues = z.output<typeof winObject>;

// A new win needs its report; an old win without one can still be saved (the report is checked against what is stored).
export const createWinSchema = withRules(winObject).refine(
  (win) => win.reportEn !== null,
  { path: ['reportEn'], message: 'Required' },
);
export type CreateWinBody = z.output<typeof createWinSchema>;

// The whole item again, plus the version the admin saw, so a second admin's change is never overwritten.
export const updateWinSchema = withRules(
  winObject.extend({ expectedVersion: z.number().int().min(1) }),
);
export type UpdateWinBody = z.output<typeof updateWinSchema>;

// A bad id answers 404, as an unknown one does, so the check is made in the service.
export const winIdSchema = z.string().max(100);

export type WinBody = z.output<typeof winObject>;
