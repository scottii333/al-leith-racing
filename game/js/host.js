// The app around the game: what it tells us at the start, and the few things we tell it. In a browser there is no app, and the game looks after itself.
const app = window.ReactNativeWebView;
let told = {};
try {
  told = JSON.parse(app?.injectedObjectJson?.() ?? '{}') || {};
} catch {
  /* the game's own defaults are fine */
}
const ask = new URLSearchParams(location.search);

export const inApp = !!app || ask.has('app');
export const language = (told.language || ask.get('language')) === 'ar' ? 'ar' : 'en';
export const tell = (type, extra = {}) => app?.postMessage?.(JSON.stringify({ type, ...extra }));

// The phone keeps the best time and the settings. A web page inside an app has no memory of its own on Android, so there the app keeps them.
const KEY = 'alr-game-',
  kept = app ? { ...told.saved } : null;
export const store = {
  get(k, d) {
    if (kept) return kept[k] ?? d;
    try {
      return JSON.parse(localStorage.getItem(KEY + k)) ?? d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    if (kept) {
      kept[k] = v;
      tell('save', { saved: kept });
      return;
    }
    try {
      localStorage.setItem(KEY + k, JSON.stringify(v));
    } catch {
      /* private windows may refuse */
    }
  },
};
