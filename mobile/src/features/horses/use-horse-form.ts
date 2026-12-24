import { useRef, useState } from 'react';

import { photoLostWords } from '@/components/ui/save-problem-text';
import { useTranslation } from '@/i18n';
import { useEditHorse } from '@/lib/api/edit-horse';
import { useAddHorse } from '@/lib/api/horses';
import type { SaveProblem } from '@/lib/api/save-problem';
import type { CheckedHorse, HorseInput, HorseProblem } from '@/lib/data/horse-input';
import { todayIso } from '@/lib/data/race-days';
import { sendChosenPhoto, useChangeHorsePhoto } from '@/lib/change-photo';
import { hasPhotoChange, type PhotoChoice } from '@/lib/photo-choice';
import { showToast } from '@/lib/toast';

import { checkHorseForm, type HorseEditing, horseChanged } from './horse-editing';
import { outcomeOfAdd } from './horse-form-outcome';

const EMPTY: HorseInput = { name: '', foaled: '', colour: '', sire: '', dam: '' };

/** Which problems belong to which box. */
const PROBLEMS_OF: Partial<Record<keyof HorseInput, readonly HorseProblem[]>> = {
  name: ['name', 'duplicate', 'wins'],
  foaled: ['foaled'],
  colour: ['colour'],
  sire: ['sire'],
  dam: ['dam'],
};

/** The boxes, their problems and Cancel; a late answer never writes on a sheet closed and opened again. */
function useHorseFields(start: HorseInput, onDone: () => void) {
  const [form, setForm] = useState<HorseInput>(start);
  const [problems, setProblems] = useState<readonly HorseProblem[]>([]);
  const [saveProblem, setSaveProblem] = useState<SaveProblem>();
  const [photo, setPhotoChoice] = useState<PhotoChoice>();
  // Counts the times the sheet was closed.
  const closes = useRef(0);

  // Changing a box clears its own problem, so the red goes away as soon as it is fixed.
  const set = <K extends keyof HorseInput>(key: K, value: HorseInput[K]) => {
    setForm((before) => ({ ...before, [key]: value }));
    const own: readonly HorseProblem[] = PROBLEMS_OF[key] ?? [];
    setProblems((before) => before.filter((problem) => !own.includes(problem)));
    setSaveProblem(undefined);
  };

  const setPhoto = (choice: PhotoChoice) => {
    setPhotoChoice(choice);
    setSaveProblem(undefined);
  };

  const cancel = () => {
    closes.current += 1;
    setForm(start);
    setPhotoChoice(undefined);
    setProblems([]);
    setSaveProblem(undefined);
    onDone();
  };

  return {
    form,
    problems,
    setProblems,
    saveProblem,
    setSaveProblem,
    closes,
    set,
    cancel,
    photo,
    setPhoto,
  };
}

type Sent = { result: Parameters<typeof outcomeOfAdd>[0]; id?: string; key?: string };

/**
 * Sends the checked horse: a new one to Add, or the edited one to Edit. An Edit that changed only
 * the photo sends no horse at all, so a name check never stops a photo.
 */
function useSendHorse(editing: HorseEditing | undefined) {
  const add = useAddHorse();
  const edit = useEditHorse();
  return async (horse: CheckedHorse, boxesChanged: boolean): Promise<Sent> => {
    if (!editing) return add(horse);
    if (!boxesChanged) return { result: 'saved', id: editing.id };
    const edited = await edit(editing.id, horse);
    return { result: edited.result, id: editing.id, key: edited.horse?.key };
  };
}

/** Sends the chosen photo for a saved horse and says how it ended, so the form can tell. */
function useSendPhoto(choice: PhotoChoice) {
  const change = useChangeHorsePhoto();
  return (id: string | undefined) => sendChosenPhoto(choice, id, change);
}

type Fields = ReturnType<typeof useHorseFields>;

/**
 * The Add or Save tap: the phone checks the boxes, our server keeps the horse, then the chosen
 * photo follows. A photo that does not arrive is said in the toast, never lost silently.
 */
function useSaveHorse(
  fields: Fields,
  existing: readonly { id?: string; name: string }[],
  editing: HorseEditing | undefined,
) {
  const { t } = useTranslation();
  const send = useSendHorse(editing);
  const sendPhoto = useSendPhoto(fields.photo);
  const start = editing?.start ?? EMPTY;
  const { form, setProblems, setSaveProblem, closes, cancel } = fields;

  return async () => {
    // The UAE's year, the one our server checks the year foaled against.
    const result = checkHorseForm(form, existing, Number(todayIso().slice(0, 4)), editing);
    if (!result.ok) {
      setProblems(result.problems);
      return;
    }
    setSaveProblem(undefined);
    const opened = closes.current;
    const sent = await send(result.horse, !editing || horseChanged(form, start));
    const outcome = outcomeOfAdd(sent.result);
    if (opened !== closes.current) return;
    if (!outcome.done) {
      setProblems(outcome.problems);
      setSaveProblem(outcome.saveProblem);
      return;
    }
    const lost = photoLostWords(await sendPhoto(sent.id));
    // Cancel during the upload already closed the sheet, so closing and the toast would repeat.
    if (opened !== closes.current) return;
    cancel();
    showToast(t(lost ?? (editing ? 'horseActions.updated' : 'addHorse.added')));
    editing?.onSaved(sent.key);
  };
}

/**
 * A horse's boxes, its problems, and Add (or Save, when `editing` is given and the boxes start
 * filled in). The phone checks the boxes, then our server checks again; Add keeps the horse for the
 * signed-in trainer, and Save only for the trainer who added it (rule R9).
 */
export function useHorseForm(
  existing: readonly { id?: string; name: string }[],
  onDone: () => void,
  editing?: HorseEditing,
) {
  const start = editing?.start ?? EMPTY;
  const fields = useHorseFields(start, onDone);
  const save = useSaveHorse(fields, existing, editing);
  const { form } = fields;

  return {
    form,
    set: fields.set,
    problems: fields.problems,
    saveProblem: fields.saveProblem,
    save,
    cancel: fields.cancel,
    changed: editing ? horseChanged(form, start) || hasPhotoChange(fields.photo) : true,
    photo: fields.photo,
    setPhoto: fields.setPhoto,
    photoUrl: editing?.photoUrl,
    editing: editing !== undefined,
  };
}
