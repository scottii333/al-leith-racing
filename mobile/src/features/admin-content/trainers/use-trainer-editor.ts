import { useState } from 'react';

import type { ContentTrainer } from '@/lib/api/admin-content-trainers';
import { useTrainerWrites } from '@/lib/api/admin-content-trainers-write';

import { useContentSave } from '../shared/use-content-save';
import { saveTrainer } from './save-trainer';
import { BLANK_FORM, fieldsChanged, formOf, isDirty, type TrainerForm } from './trainer-form';
import { checkTrainerForm, isValid, type TrainerBox, type TrainerProblems } from './trainer-input';
import { useTrainerVisibility } from './use-trainer-visibility';

type Reload = () => Promise<readonly ContentTrainer[] | undefined>;

/** What is typed, what our server holds, and what each box complains about. */
function useTrainerForm(initial: ContentTrainer | undefined) {
  const [base, setBase] = useState(initial);
  const [form, setForm] = useState<TrainerForm>(initial ? formOf(initial) : BLANK_FORM);
  const [problems, setProblems] = useState<TrainerProblems>({});
  const change = (patch: Partial<TrainerForm>) => {
    setForm((now) => ({ ...now, ...patch }));
    // A box that is typed in again may be right now, so its complaint goes.
    setProblems((now) => {
      const next = { ...now };
      for (const box of Object.keys(patch)) delete next[box as TrainerBox];
      return next;
    });
  };
  const adopt = (trainer: ContentTrainer) => {
    setBase(trainer);
    setForm(formOf(trainer));
    setProblems({});
  };
  return { base, setBase, form, problems, setProblems, change, adopt };
}

/**
 * Everything the trainer editor does: Save (the boxes, then the horses), keeping the photo's
 * description before a photo is sent, hiding and bringing back, and loading again after "someone
 * changed this".
 */
export function useTrainerEditor(initial: ContentTrainer | undefined, reload: Reload) {
  const writes = useTrainerWrites();
  const { base, setBase, form, problems, setProblems, change, adopt } = useTrainerForm(initial);
  const visibility = useTrainerVisibility(base);
  const saved = base ? formOf(base) : BLANK_FORM;
  const [hasPhoto, dirty] = [base?.photoUrl !== undefined, isDirty(form, saved)];

  // The form is checked first; the boxes with a problem show it and nothing is sent.
  const validate = (needsPhotoText: boolean): boolean => {
    const found = checkTrainerForm(form, needsPhotoText);
    setProblems(found);
    return isValid(found);
  };
  const save = async () =>
    validate(hasPhoto) ? saveTrainer(writes, form, base, setBase) : undefined;
  const content = useContentSave({ kind: 'trainer', dirty: dirty && !visibility.left, save });

  /** Keeps the typed boxes first, because a photo is kept only with its description. False when it could not; the form says why. */
  const keepText = async (): Promise<boolean> => {
    if (!validate(true)) return false;
    if (!fieldsChanged(form, saved)) return true;
    const result = await saveTrainer(writes, { ...form, horseIds: saved.horseIds }, base, setBase);
    if (!result.ok) content.showProblem(result.problem);
    return result.ok;
  };

  const reloadForm = async () => {
    const fresh = (await reload())?.find((trainer) => trainer.id === base?.id);
    if (fresh) adopt(fresh);
    content.clearProblem();
  };

  return {
    base,
    setBase,
    form,
    problems,
    change,
    content,
    keepText,
    reloadForm,
    visibility,
    dirty,
    hasPhoto,
  };
}
