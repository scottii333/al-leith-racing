import { useState } from 'react';

import { horseView, type HorseView, type OpenedHorse } from './horse-view';

/** What to show for the link; the page keeps its horse when Edit horse gives it a new link. */
export function useHorseView(ask: Omit<Parameters<typeof horseView>[0], 'opened'>): HorseView {
  const [opened, setOpened] = useState<OpenedHorse>();
  const view = horseView({ ...ask, opened });
  const id = view.show === 'page' ? view.horse.id : undefined;
  if (id && (opened?.id !== id || opened.key !== ask.key)) setOpened({ key: ask.key, id });
  return view;
}
