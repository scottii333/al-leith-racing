import type { ContentTrainer } from '@/lib/api/admin-content-trainers';
import { savedTrainer, type trainerWrites } from '@/lib/api/admin-content-trainers-write';
import type { ContentWrite } from '@/lib/api/admin-content-write';

import { fieldsChanged, fieldsOf, formOf, horsesChanged, type TrainerForm } from './trainer-form';

type Writes = Pick<ReturnType<typeof trainerWrites>, 'create' | 'edit' | 'setHorses'>;

const UNREADABLE: ContentWrite = { ok: false, problem: 'unavailable' };

/** The boxes first (a new trainer is made, an old one edited), then the horses, which our server keeps in a request of their own. */
async function saveBoxes(writes: Writes, form: TrainerForm, base: ContentTrainer | undefined) {
  const fields = fieldsOf(form);
  if (!fields) return { result: UNREADABLE, trainer: base };
  const result = base
    ? await writes.edit(base.id, fields, base.version)
    : await writes.create(fields);
  return { result, trainer: savedTrainer(result) ?? (result.ok ? undefined : base) };
}

/**
 * Saves what changed, in as many requests as it takes, and tells `onSaved` after each one so the
 * form always knows the version our server holds now. Stops at the first refusal; what was already
 * kept stays kept and the form still shows the rest as unsaved.
 */
export async function saveTrainer(
  writes: Writes,
  form: TrainerForm,
  base: ContentTrainer | undefined,
  onSaved: (trainer: ContentTrainer) => void,
): Promise<ContentWrite> {
  let current = base;
  let result: ContentWrite = { ok: true, data: undefined };
  if (!current || fieldsChanged(form, formOf(current))) {
    const boxes = await saveBoxes(writes, form, current);
    if (!boxes.result.ok) return boxes.result;
    if (!boxes.trainer) return UNREADABLE;
    [current, result] = [boxes.trainer, boxes.result];
    onSaved(current);
  }
  if (horsesChanged(form, formOf(current))) {
    result = await writes.setHorses(current.id, form.horseIds, current.version);
    const after = savedTrainer(result);
    if (after) onSaved(after);
  }
  return result;
}
