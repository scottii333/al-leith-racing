import { useSyncExternalStore } from 'react';

/** How long a toast stays: long enough to read two or three words, short enough not to linger (decision 0071). */
export const TOAST_MS = 2500;

/** A toast says a change was kept (a tick) or could not be kept (a warning sign). */
export type ToastTone = 'done' | 'problem';

/** The toast on screen: its words, its tone, and a number that changes with each new toast so it shows again. */
export type Toast = { text: string; id: number; tone: ToastTone };

let current: Toast | undefined;
let nextId = 1;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function set(toast: Toast | undefined) {
  current = toast;
  listeners.forEach((listener) => listener());
}

/** Hides the toast now, as a tap on it does. */
export function hideToast(): void {
  clearTimeout(timer);
  timer = undefined;
  set(undefined);
}

/** Shows a short message at the top, "saved" by default; a new one replaces the last and starts its own time. */
export function showToast(text: string, tone: ToastTone = 'done', lastsMs = TOAST_MS): void {
  clearTimeout(timer);
  set({ text, id: nextId++, tone });
  timer = setTimeout(hideToast, lastsMs);
}

export function getToast(): Toast | undefined {
  return current;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The toast to draw, updated the moment one is shown or hidden. */
export function useToast(): Toast | undefined {
  return useSyncExternalStore(subscribe, getToast);
}
