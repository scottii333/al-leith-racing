import { Observe, ObserveInteractiveMarker, ObserveRoot } from 'expo-observe';

// Apple wants a yes before usage or crash data is collected (guideline 5.1.1(ii)), and the app does
// not ask yet. So app.json starts Observe as "not-granted" and nothing here grants it, which means
// it collects and sends nothing (decision 0055).

// This must run before any screen opens: the screen timings cannot be switched on later.
Observe.configure({
  integrations: {
    // What a page is opened with can point at a person, so only the page's pattern (such as /member/[key]) is sent.
    'expo-router': { filteredParams: ['key', 'id', 'kind', 'name'] },
    'react-native-reanimated': true,
  },
});

/** Wraps the app's root so EAS Observe can time the start-up and every change of screen (decision 0055). */
export const withObserve = ObserveRoot.wrap;

/** Rendered once a screen can be used. The first one in a session marks the whole app as ready. */
export const ScreenReady = ObserveInteractiveMarker;
