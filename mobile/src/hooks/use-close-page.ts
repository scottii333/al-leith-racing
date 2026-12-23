import { useNavigation, usePreventRemove, useRoute } from 'expo-router';
import { useState } from 'react';

import { usePressOnce } from '@/hooks/use-press-once';

type StackState = { key: string; routes: readonly { key: string }[] };

/** Whether a page is still in its stack: Back takes it out. */
function isOpen(page: string, state: StackState | undefined): boolean {
  return state?.routes.some((route) => route.key === page) ?? false;
}

/**
 * What closes one page and no other, or nothing once that page is gone. A save can end after Back
 * or a tap on another tab, and a plain "go back" would then close the page the person went to.
 */
export function closeOnly(page: string, state: StackState | undefined) {
  if (!state || !isOpen(page, state)) return undefined;
  return { type: 'GO_BACK', source: page, target: state.key };
}

/** Asks, after a wait, whether the page this is used in is still open. */
export function usePageOpen(): () => boolean {
  const navigation = useNavigation();
  const page = useRoute().key;
  return () => isOpen(page, navigation.getState());
}

/** Closes the page this is used in, for the end of a save. */
export function useClosePage(): () => void {
  const navigation = useNavigation();
  const page = useRoute().key;
  return () => {
    const action = closeOnly(page, navigation.getState());
    if (action) navigation.dispatch(action);
  };
}

/**
 * A save that holds the phone's Back until it ends, as Cancel is, so its answer is never missed.
 * `save` gets `leave`, which lets go of Back and closes the page.
 */
export function useHeldSave(save: (leave: () => void) => unknown) {
  const close = useClosePage();
  const [saving, setSaving] = useState(false);
  const letGo = usePreventRemove(saving, () => {});
  const leave = () => {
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
