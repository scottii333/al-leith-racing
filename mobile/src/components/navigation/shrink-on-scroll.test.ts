import { nextShrink, STEP, TOP_ZONE } from './shrink-on-scroll';

const full = { shrunk: false, anchorY: 0 };

describe('nextShrink', () => {
  it('stays full size near the top, even scrolling down', () => {
    expect(nextShrink(full, TOP_ZONE - 1)).toEqual({ shrunk: false, anchorY: TOP_ZONE - 1 });
  });

  it('shrinks once the page moves down past the top zone by more than a step', () => {
    expect(nextShrink({ shrunk: false, anchorY: 100 }, 100 + STEP + 1)).toEqual({
      shrunk: true,
      anchorY: 100 + STEP + 1,
    });
  });

  it('ignores small wobbles either way', () => {
    const small = { shrunk: true, anchorY: 300 };
    expect(nextShrink(small, 300 + STEP)).toBe(small);
    expect(nextShrink(small, 300 - STEP)).toBe(small);
  });

  it('grows back as soon as the page moves up by more than a step', () => {
    expect(nextShrink({ shrunk: true, anchorY: 500 }, 500 - STEP - 1)).toEqual({
      shrunk: false,
      anchorY: 500 - STEP - 1,
    });
  });

  it('adds up slow scrolling: many tiny moves down still shrink it', () => {
    let state = { shrunk: false, anchorY: 200 };
    for (let y = 202; y <= 220; y += 2) state = nextShrink(state, y);
    expect(state.shrunk).toBe(true);
  });

  it('grows back at the top after being small', () => {
    expect(nextShrink({ shrunk: true, anchorY: 60 }, 0).shrunk).toBe(false);
  });
});
