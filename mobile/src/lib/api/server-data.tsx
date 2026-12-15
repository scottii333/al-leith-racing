import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { AppState } from 'react-native';

import { ApiFailure } from '@/lib/api/client';
import { clearOnSignOut } from '@/lib/session';

/** A list this new is shown as it is; an older one is shown too, then quietly refreshed. */
const FRESH_MS = 30_000;
/** How long a list nobody is looking at stays saved, so going back to it is instant. */
const KEEP_MS = 60 * 60_000;
/** Two more tries, a second and then two seconds apart, before the screen says it cannot load. */
const MAX_RETRIES = 2;

/** Only a lost connection or a busy server can pass; a refusal or a sign-out stays the same however often we ask. */
export function shouldRetry(failures: number, error: unknown): boolean {
  if (failures >= MAX_RETRIES || !(error instanceof ApiFailure)) return false;
  return error.problem === 'network' || error.problem === 'unavailable';
}

/** The app's one store of lists loaded from our API (decision 0067). */
export const serverData = new QueryClient({
  defaultOptions: {
    queries: { staleTime: FRESH_MS, gcTime: KEEP_MS, retry: shouldRetry },
  },
});

// A phone has no browser tab to focus, so the app coming back to the front counts instead.
focusManager.setEventListener((setFocused) => {
  const subscription = AppState.addEventListener('change', (state) =>
    setFocused(state === 'active'),
  );
  return () => subscription.remove();
});

// The next person on this phone must never see the last person's lists.
clearOnSignOut(() => {
  void serverData.cancelQueries();
  serverData.clear();
});

/** Gives every screen below it the shared store of lists. */
export function ServerDataProvider({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={serverData}>{children}</QueryClientProvider>;
}
