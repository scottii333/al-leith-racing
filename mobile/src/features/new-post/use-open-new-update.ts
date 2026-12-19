import { useSegments } from 'expo-router';

import { useOpenScreen } from '@/hooks/use-open-screen';

import { newUpdateHref } from './new-update-href';

/** What the empty "No updates yet." button does: the same as the menu's +, over the tab the trainer is on. */
export function useOpenNewUpdate(): () => void {
  const segments = useSegments();
  const openScreen = useOpenScreen();
  return () => openScreen(newUpdateHref(segments));
}
