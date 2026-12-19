import { Alert } from 'react-native';
import { useState } from 'react';

import { useTranslation } from '@/i18n';
import {
  type ContentHorse,
  isHorseName,
  tidyHorseName,
  useContentHorses,
  useHorseActions,
} from '@/lib/api/admin-content-horses';
import type { BredIn } from '@/lib/data/stable-horses';

import { askVisibility, showVisibilityFailure } from '../shared/content-asks';
import { useContentSave } from '../shared/use-content-save';
import { horseProblems } from './horse-problems';

type Translate = ReturnType<typeof useTranslation>['t'];

/** The alert for "someone changed this": the admin loads the newest version, or keeps editing. */
function askToLoad(t: Translate, onLoad: () => void) {
  Alert.alert(t('adminContent.conflict.title'), t('adminContent.horses.conflictText'), [
    { text: t('adminContent.horses.loadNew'), onPress: onLoad },
    { text: t('admin.cancel'), style: 'cancel' },
  ]);
}

/** The boxes of the editor and the version they were filled from; "Load new version" moves it on. */
function useHorseBoxes(horse: ContentHorse | undefined) {
  const server = useContentHorses();
  const [base, setBase] = useState(horse);
  const [name, setName] = useState(base?.name ?? '');
  const [bredIn, setBredIn] = useState<BredIn | undefined>(base?.bredIn);
  const [nameBad, setNameBad] = useState(false);
  const dirty = base
    ? tidyHorseName(name) !== base.name || bredIn !== base.bredIn
    : name.trim() !== '' || bredIn !== undefined;

  const loadNewVersion = async () => {
    const fresh = (await server.reload())?.find((item) => item.id === base?.id);
    if (!fresh) return;
    setBase(fresh);
    setName(fresh.name);
    setBredIn(fresh.bredIn);
    setNameBad(false);
  };
  const checkName = () => {
    const ok = isHorseName(name);
    setNameBad(!ok);
    return ok;
  };
  const typeName = (text: string) => {
    setName(text);
    setNameBad(false);
  };
  return { base, name, bredIn, nameBad, dirty, setBredIn, typeName, checkName, loadNewVersion };
}

/** Hide, or bring back, the horse the editor is open on: asks first, then leaves with a toast. */
function useToggleHidden(base: ContentHorse | undefined, finish: (toast: ToastWords) => void) {
  const { t } = useTranslation();
  const actions = useHorseActions();
  return () => {
    if (!base) return;
    const ask = {
      action: base.hidden ? ('restore' as const) : ('hide' as const),
      kind: 'horse' as const,
      name: base.name,
      t,
    };
    askVisibility(ask, async () => {
      const result = await actions.setHidden(base, !base.hidden);
      if (!result.ok) return showVisibilityFailure(ask, result.problem);
      finish(base.hidden ? 'adminContent.horses.restoredToast' : 'adminContent.horses.hiddenToast');
    });
  };
}

type ToastWords = 'adminContent.horses.restoredToast' | 'adminContent.horses.hiddenToast';

/** Everything the horse editor does: its boxes, Save (add or edit), Hide or Restore, and where each problem is said. */
export function useHorseEditor(horse: ContentHorse | undefined) {
  const { t } = useTranslation();
  const actions = useHorseActions();
  const boxes = useHorseBoxes(horse);
  const { base, name, bredIn } = boxes;

  const form = useContentSave({
    kind: 'horse',
    dirty: boxes.dirty,
    saved: base ? undefined : 'addHorse.added',
    save: async () => {
      if (!boxes.checkName()) return undefined;
      const draft = { name, bredIn };
      const result = base ? await actions.update(base, draft) : await actions.create(draft);
      if (!result.ok && result.problem === 'conflict') askToLoad(t, boxes.loadNewVersion);
      return result;
    },
  });
  const toggleHidden = useToggleHidden(base, form.finish);
  const problems = horseProblems(form.problem, boxes.nameBad);

  return {
    ...boxes,
    form: { ...form, problem: problems.line },
    nameError: problems.nameWords ? t(problems.nameWords) : undefined,
    toggleHidden,
    typeName: (text: string) => {
      boxes.typeName(text);
      form.clearProblem();
    },
  };
}
