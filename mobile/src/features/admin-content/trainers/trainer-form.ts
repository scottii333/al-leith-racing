import type { ContentTrainer, TrainerCountry } from '@/lib/api/admin-content-trainers';
import type { TrainerFields } from '@/lib/api/admin-content-trainers-write';

/** What the editor holds while it is open: every box as typed, and the horses in order. */
export type TrainerForm = {
  fullName: string;
  fullNameAr: string;
  country: TrainerCountry | undefined;
  knownFor: string;
  bioEn: string;
  bioAr: string;
  photoAltEn: string;
  photoAltAr: string;
  horseIds: readonly string[];
};

export const BLANK_FORM: TrainerForm = {
  fullName: '',
  fullNameAr: '',
  country: undefined,
  knownFor: '',
  bioEn: '',
  bioAr: '',
  photoAltEn: '',
  photoAltAr: '',
  horseIds: [],
};

/** The form a saved trainer fills in. */
export function formOf(trainer: ContentTrainer): TrainerForm {
  return {
    fullName: trainer.fullName,
    fullNameAr: trainer.fullNameAr,
    country: trainer.country,
    knownFor: trainer.knownFor ?? '',
    bioEn: trainer.bioEn ?? '',
    bioAr: trainer.bioAr ?? '',
    photoAltEn: trainer.photoAltEn ?? '',
    photoAltAr: trainer.photoAltAr ?? '',
    horseIds: trainer.horseIds,
  };
}

/** A name or line as it will be saved: trimmed, with single spaces. */
export const tidy = (value: string) => value.trim().replace(/\s+/g, ' ');

/** One line: a pasted new line becomes a space, because our server keeps these boxes to one line. */
export const oneLine = (value: string) => value.replace(/\s*[\r\n]+\s*/g, ' ');

const orNothing = (value: string) => tidy(value) || undefined;

/** The boxes as they are saved, or nothing while the country is not chosen. */
export function fieldsOf(form: TrainerForm): TrainerFields | undefined {
  if (!form.country) return undefined;
  return {
    fullName: tidy(form.fullName),
    fullNameAr: tidy(form.fullNameAr),
    country: form.country,
    knownFor: orNothing(form.knownFor),
    bioEn: orNothing(form.bioEn),
    bioAr: orNothing(form.bioAr),
    photoAltEn: orNothing(form.photoAltEn),
    photoAltAr: orNothing(form.photoAltAr),
  };
}

/** Every box with its spaces tidied, so two forms that save the same words read the same. */
const tidied = (form: TrainerForm) =>
  JSON.stringify([
    tidy(form.fullName),
    tidy(form.fullNameAr),
    form.country,
    tidy(form.knownFor),
    tidy(form.bioEn),
    tidy(form.bioAr),
    tidy(form.photoAltEn),
    tidy(form.photoAltAr),
  ]);

/** True when a box differs from what is saved, ignoring spaces that would not be saved. */
export function fieldsChanged(form: TrainerForm, saved: TrainerForm): boolean {
  return tidied(form) !== tidied(saved);
}

/** True when the horses, or their order, differ from what is saved. */
export function horsesChanged(form: TrainerForm, saved: TrainerForm): boolean {
  return form.horseIds.join() !== saved.horseIds.join();
}

/** True when there is anything to save: Save works and leaving asks first. */
export function isDirty(form: TrainerForm, saved: TrainerForm): boolean {
  return fieldsChanged(form, saved) || horsesChanged(form, saved);
}
