import { useNavigation, usePreventRemove, useRoute } from 'expo-router';
import { useState } from 'react';

import { askLeave } from '@/hooks/ask-leave';
import { hasPageBehind } from '@/hooks/use-back';
import { usePressOnce } from '@/hooks/use-press-once';
import { useTranslation } from '@/i18n';

type StackState = {
  key: string;
  index: number;
  routes: readonly { key: string; name: string }[];
};

/** The page a closed one leaves behind when nothing is under it. Every members' tab can show each of these. */
type ParentPage =
  'home' | 'races' | 'horses' | 'account' | 'admin-members' | 'admin-reports' | 'admin-content';

/**
 * What closes one page and no other, or nothing once that page is gone. A save can end after Back
 * or a tap on another tab, and a plain "go back" would then close the page the person went to.
 */
export function closeOnly(page: string, state: StackState | undefined, parent: ParentPage) {
  const at = state?.routes.findIndex((route) => route.key === page) ?? -1;
  if (!state || at === -1) return undefined;
  const aim = { source: page, target: state.key };
  if (hasPageBehind({ ...state, index: at })) return { type: 'GO_BACK', ...aim };
  // The only page of a tab opened straight onto it: a "go back" would do nothing and leave the form up.
  return { type: 'REPLACE', payload: { name: parent }, ...aim };
}

/**
 * Closes one page together with the page under it, when that one is named `under`. For a deletion:
 * the deleted thing's own page would only say "not found".
 */
export function closeWithPageUnder(
  page: string,
  state: StackState | undefined,
  { under, parent }: { under: string; parent: ParentPage },
) {
  const at = state?.routes.findIndex((route) => route.key === page) ?? -1;
  if (!state || at < 1 || state.routes[at - 1]?.name !== under)
    return closeOnly(page, state, parent);
  const aim = { source: page, target: state.key };
  if (hasPageBehind({ ...state, index: at - 1 }))
    return { type: 'POP', payload: { count: 2 }, ...aim };
  // Nothing is under the two pages, so the list takes the place of this one.
  return { type: 'REPLACE', payload: { name: parent }, ...aim };
}

/** Asks, after a wait, whether the page this is used in is still open. */
export function usePageOpen(): () => boolean {
  const navigation = useNavigation();
  const page = useRoute().key;
  return () => closeOnly(page, navigation.getState(), 'home') !== undefined;
}

/** Closes the page this is used in, for the end of a save. */
export function useClosePage(parent: ParentPage): () => void {
  const navigation = useNavigation();
  const page = useRoute().key;
  return () => {
    const action = closeOnly(page, navigation.getState(), parent);
    if (action) navigation.dispatch(action);
  };
}

/** Closes this page and the one under it when that is named `under`, for the end of a deletion. */
export function useCloseWithPageUnder(under: string, parent: ParentPage): () => void {
  const navigation = useNavigation();
  const page = useRoute().key;
  return () => {
    const action = closeWithPageUnder(page, navigation.getState(), { under, parent });
    if (action) navigation.dispatch(action);
  };
}

/**
 * A save during which Back asks first, as New update does, so its answer is not missed by accident
 * and a long upload never traps anyone. `save` gets `leave`, which closes the page without asking.
 */
export function useHeldSave(parent: ParentPage, save: (leave: () => void) => unknown) {
  const { t } = useTranslation();
  const close = useClosePage(parent);
  const stillOpen = usePageOpen();
  const [saving, setSaving] = useState(false);
  const letGo = usePreventRemove(saving, ({ repeat }) =>
    askLeave(t, 'common.leaveSaving', () => {
      if (!stillOpen()) return;
      setSaving(false);
      repeat();
    }),
  );
  const leave = () => {
    // A save with nothing to send ends within the tap, before the hold it began could be let go.
    setSaving(false);
    letGo();
    close();
  };
  return usePressOnce(async () => {
    setSaving(true);
    try {
      await save(leave);
    } finally {
      setSaving(false);
    }
  });
}
