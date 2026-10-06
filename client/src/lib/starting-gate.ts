/**
 * Plays the starting gate around an action (browser only): the gate closes
 * over the page first, the action runs while the screen is covered (a page
 * change, a theme switch), then the gate opens on the result.
 *
 * Phases are set on `#starting-gate` as `data-phase`; the animations are in
 * `globals.css`. A full page load plays its own one-piece version (see
 * `StartingGateReveal`).
 */
type Phase = "closing" | "covered" | "opening";

let busy = false;
let timers: number[] = [];

const gate = () => document.getElementById("starting-gate");

function setPhase(phase: Phase) {
  const element = gate();
  if (!element) return;
  // The first-visit script hides a repeat gate with display:none.
  element.style.display = "";
  element.dataset.phase = phase;
}

function later(action: () => void, ms: number) {
  timers.push(window.setTimeout(action, ms));
}

/** How long the gate takes to close (a short fade with reduced motion). */
const closeMs = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 200 : 550;

/** True while a close → action → open round is under way. */
export const gateIsBusy = () => busy;

/**
 * Closes the gate, then runs `action`. The caller opens it again with
 * `openGate()` once the result is on screen — or passes `openAfter` (ms after
 * the action) when the result is instant, like a theme switch.
 */
export function closeGateThen(
  action: () => void,
  {
    openAfter,
    giveUpAfter = 5000,
  }: { openAfter?: number; giveUpAfter?: number } = {},
) {
  if (busy) return;
  busy = true;
  setPhase("closing");
  later(() => {
    action();
    // Never leave the screen covered if the result never arrives.
    later(() => openGate(0), openAfter ?? giveUpAfter);
  }, closeMs());
}

/** How long the closed gate rests on the logo before it opens, so the logo is seen. */
export const GATE_HOLD_MS = 550;

/** Opens the gate on the new page or theme, after the logo has been seen. */
export function openGate(holdMs = GATE_HOLD_MS) {
  timers.forEach(window.clearTimeout);
  timers = [];
  later(() => {
    setPhase("opening");
    busy = false;
  }, holdMs);
}

/** The result arrived without us closing the gate first (browser back button). */
export function coverThenOpen() {
  setPhase("covered");
  openGate();
}
