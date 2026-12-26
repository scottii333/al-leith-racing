import { useRef, useState } from 'react';
import { Alert } from 'react-native';

import { photoLostWords } from '@/components/ui/save-problem-text';
import { usePhotoPicker } from '@/hooks/use-photo-picker';
import { type MessageKey, useTranslation } from '@/i18n';
import type { AdminWin, WinsData } from '@/lib/api/admin-content-wins';
import { useChangeWinPhoto } from '@/lib/api/admin-content-wins-photo';
import { useWinWrites, winOfAnswer } from '@/lib/api/admin-content-wins-write';
import type { PickedPhoto } from '@/lib/pick-photo';

import { askVisibility, showVisibilityFailure } from '../shared/content-asks';
import { useContentSave } from '../shared/use-content-save';
import {
  checkWin,
  emptyWinForm,
  formOfWin,
  hasErrors,
  winBody,
  winChanged,
  type WinErrors,
  type WinForm,
  type WinTextField,
} from './win-form';
import { addAskWords } from './win-news';

type Translate = ReturnType<typeof useTranslation>['t'];
type Reload = () => Promise<WinsData | undefined>;

/** The alert for "someone changed this win": Reload brings in their version, Keep editing stays. */
function askToReload(t: Translate, onReload: () => void) {
  Alert.alert(t('adminContent.conflict.title'), t('adminContent.wins.conflictText'), [
    { text: t('adminContent.conflict.reload'), onPress: onReload },
    { text: t('adminContent.discard.keep'), style: 'cancel' },
  ]);
}

/** Asked before a new win is made, saying whether it sends news, so a wrongly chosen day is caught in time. True when the admin says yes. */
function askToAdd(t: Translate, raceDate: string): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      t('adminContent.wins.addAsk.title'),
      t(addAskWords(raceDate)),
      [
        { text: t('admin.cancel'), style: 'cancel', onPress: () => resolve(false) },
        { text: t('adminContent.wins.addAsk.confirm'), onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

/** The win after a photo was kept: only the version and photos move, so the words stay as the admin typed them. */
function withPhotoVersion(win: AdminWin, saved: AdminWin): AdminWin {
  return {
    ...win,
    version: saved.version,
    photoUrl: saved.photoUrl,
    newsPhotoUrl: saved.newsPhotoUrl,
  };
}

/** The boxes, the version they were filled from, and the photo chosen for a new win. "Reload" moves the version on. */
function useWinBoxes(win: AdminWin | undefined, reload: Reload) {
  const [base, setBase] = useState(win);
  const [form, setForm] = useState(() => (win ? formOfWin(win) : emptyWinForm()));
  const [errors, setErrors] = useState<WinErrors>({});
  const [picked, setPicked] = useState<PickedPhoto>();
  const dirty = picked !== undefined || winChanged(form, base ? formOfWin(base) : emptyWinForm());

  const change = (next: Partial<WinForm>) => setForm((now) => ({ ...now, ...next }));
  const set = (field: WinTextField, value: string) => {
    change({ [field]: value });
    setErrors((now) => ({ ...now, [field]: undefined }));
  };
  const loadNewVersion = async () => {
    const fresh = (await reload())?.wins.find((item) => item.id === base?.id);
    if (!fresh) return;
    setBase(fresh);
    setForm(formOfWin(fresh));
    setErrors({});
  };
  return {
    base,
    form,
    errors,
    picked,
    dirty,
    set,
    change,
    setErrors,
    setPicked,
    loadNewVersion,
    keepPhotoVersion: (saved: AdminWin) => setBase((now) => now && withPhotoVersion(now, saved)),
  };
}

type Boxes = ReturnType<typeof useWinBoxes>;

/** Save for Add win and Edit win, and the toast's words, which say so when a new win's photo did not arrive. */
function useSaveWin(boxes: Boxes) {
  const { t } = useTranslation();
  const writes = useWinWrites();
  const changePhoto = useChangeWinPhoto();
  const photoLost = useRef<MessageKey>(undefined);
  const { base, form, picked } = boxes;

  const edit = async (win: AdminWin) => {
    const result = await writes.update(win.id, winBody(form), win.version);
    if (!result.ok && result.problem === 'conflict') askToReload(t, boxes.loadNewVersion);
    return result;
  };
  const add = async () => {
    if (!(await askToAdd(t, form.raceDate))) return undefined;
    const result = await writes.create(winBody(form));
    const created = winOfAnswer(result);
    photoLost.current = undefined;
    if (created && picked) {
      const sent = await changePhoto(created.id, 'photo', { kind: 'set', photo: picked });
      photoLost.current = photoLostWords(sent);
    }
    return result;
  };
  const save = async () => {
    const found = checkWin(form, {
      report: base ? Boolean(base.reportEn) : true,
      photoAlt: !base && picked !== undefined,
    });
    boxes.setErrors(found);
    if (hasErrors(found)) return undefined;
    return base ? edit(base) : add();
  };
  const saved = (): MessageKey => {
    if (photoLost.current) return photoLost.current;
    return base ? 'adminContent.saved.win' : 'adminContent.wins.added';
  };
  return { save, saved };
}

/** Hide, or bring back, the win the editor is open on: asks first, then leaves with a toast. */
function useToggleHidden(base: AdminWin | undefined, finish: (words: MessageKey) => void) {
  const { t } = useTranslation();
  const writes = useWinWrites();
  return () => {
    if (!base) return;
    const action = base.hidden ? ('restore' as const) : ('hide' as const);
    const ask = { action, kind: 'win' as const, name: '', t };
    askVisibility(ask, async () => {
      const result = await (base.hidden ? writes.restore(base.id) : writes.hide(base.id));
      if (!result.ok) return showVisibilityFailure(ask, result.problem);
      finish(base.hidden ? 'adminContent.wins.restoredToast' : 'adminContent.wins.hiddenToast');
    });
  };
}

/**
 * Everything the win editor does: its boxes, Save (Add win or Edit win), Hide or Restore, and the
 * photo of a new win, which is sent once the win exists.
 */
export function useWinEditor(win: AdminWin | undefined, reload: Reload) {
  const boxes = useWinBoxes(win, reload);
  const saving = useSaveWin(boxes);
  const saver = useContentSave({
    kind: 'win',
    dirty: boxes.dirty,
    save: saving.save,
    saved: saving.saved,
  });
  const toggleHidden = useToggleHidden(boxes.base, saver.finish);
  return {
    ...boxes,
    saver,
    toggleHidden,
    pickNewPhoto: usePhotoPicker(boxes.setPicked),
    set: (field: WinTextField, value: string) => {
      boxes.set(field, value);
      saver.clearProblem();
    },
    setTrainers: (ids: string[]) => boxes.change({ trainerIds: ids }),
    setFocus: (x: number) => boxes.change({ photoFocusX: x }),
  };
}
