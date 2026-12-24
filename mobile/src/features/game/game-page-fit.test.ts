import { heroHeight, stepsFitSideBySide, stepWidth } from './game-page-fit';

describe('the picture on the Game tab', () => {
  it('leaves room for Play and the steps on the usual phones', () => {
    expect(heroHeight(874)).toBe(461);
    expect(heroHeight(915)).toBe(482);
  });

  it('never gets too low for the horse and its rider', () => {
    expect(heroHeight(568)).toBe(300);
    // Sideways, while the game is open on top.
    expect(heroHeight(402)).toBe(300);
  });
});

describe('the three steps', () => {
  it('are three equal columns that never need more than the page', () => {
    expect(stepWidth(408)).toBe(128);
    for (const width of [288, 343, 370, 408]) {
      expect(stepWidth(width) * 3 + 24).toBeLessThanOrEqual(width);
    }
  });

  it.each([320, 360, 402, 440])('sit side by side on a phone %i wide', (phone) => {
    expect(stepsFitSideBySide({ width: phone - 32, fontScale: 1 })).toBe(true);
  });

  it('go one per row with large text', () => {
    expect(stepsFitSideBySide({ width: 402 - 32, fontScale: 1.4 })).toBe(false);
    expect(stepsFitSideBySide({ width: 320 - 32, fontScale: 1.1 })).toBe(false);
  });

  it('do not change when the text is made smaller', () => {
    expect(stepsFitSideBySide({ width: 300 - 32, fontScale: 0.8 })).toBe(false);
  });
});
