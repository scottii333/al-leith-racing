import { act, createElement } from 'react';
// Comes with jest-expo, our test setup, so it is no library of its own to keep up to date.
import { createRoot } from 'test-renderer';

import { ServerDataProvider } from '@/lib/api/server-data';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

/** Runs a hook in real React for a test, so what it keeps from one drawing to the next counts too. */
export async function drawHook<Answer>(hook: () => Answer) {
  const root = createRoot();
  let answer: Answer | undefined;
  function Drawn() {
    answer = hook();
    return null;
  }
  const draw = () =>
    act(async () => {
      root.render(createElement(ServerDataProvider, null, createElement(Drawn)));
    });
  await draw();
  return {
    /** What the hook answered the last time it was drawn. */
    now: () => answer as Answer,
    /** Draws it again, for example after the test changed what it is given. */
    again: draw,
    /** Does something in it, such as a tap, and waits until everything it started has ended. */
    run: (step: (answer: Answer) => unknown) =>
      act(async () => {
        await step(answer as Answer);
      }),
    close: () => act(async () => root.unmount()),
  };
}
