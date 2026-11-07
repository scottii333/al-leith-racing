import { CREST, crestGlide, MARK, markLeft, TIMING } from './launch-motion';

describe('the launch animation', () => {
  it('moves the crest from the middle of the screen onto the brand mark', () => {
    const glide = crestGlide({ width: 402, height: 874, markLeft: 24, markTop: 78 });
    expect(glide.dx).toBe(24 + MARK / 2 - 402 / 2);
    expect(glide.dy).toBe(78 + MARK / 2 - 874 / 2);
    expect(glide.scale).toBeCloseTo(MARK / CREST);
  });

  it('puts the brand mark on the right in Arabic', () => {
    expect(markLeft(402, { left: 24, right: 24 }, false)).toBe(24);
    expect(markLeft(402, { left: 24, right: 24 }, true)).toBe(402 - 24 - MARK);
  });

  it('ends within about two seconds', () => {
    const end = TIMING.hold + TIMING.glide + TIMING.crestOut;
    expect(end).toBeLessThanOrEqual(2000);
    expect(TIMING.backgroundOutAt + TIMING.backgroundOut).toBeLessThanOrEqual(end);
  });
});
