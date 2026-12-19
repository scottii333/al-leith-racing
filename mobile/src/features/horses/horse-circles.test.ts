import { cardCircle, horseLook, pageCircle, PICKER_CIRCLE, tileCircle } from './horse-circles';

describe('horseLook', () => {
  it('puts a photo in the circle on cards, tiles and pickers', () => {
    expect(horseLook(true, false)).toBe('photo-in-circle');
  });

  it('lets a photo fill the cover only on the horse page', () => {
    expect(horseLook(true, true)).toBe('photo-fills');
  });

  it.each([false, true])('shows the logo when there is no photo (page: %s)', (page) => {
    expect(horseLook(false, page)).toBe('logo-in-circle');
  });
});

describe('the circles', () => {
  it('matches the canvas card (208.5 tall: 98.6 circle, 52 logo, 7 from the top)', () => {
    const circle = cardCircle(208.5);
    expect(circle.size).toBeCloseTo(98.6, 0);
    expect(circle.logo).toBeCloseTo(52, 0);
    expect(circle.top).toBeCloseTo(7.05, 1);
  });

  it('matches the canvas tile (179 across: 88.8 circle, 52 logo, centred)', () => {
    const circle = tileCircle(179);
    expect(circle.size).toBeCloseTo(88.784, 1);
    expect(circle.logo).toBeCloseTo(52, 0);
    expect(circle.top).toBeUndefined();
  });

  it('keeps the picker and page numbers of the canvas', () => {
    expect(PICKER_CIRCLE).toEqual({ size: 76, logo: 46, top: 20 });
    expect(pageCircle(150)).toEqual({ size: 152, logo: 120, top: 150 });
  });
});
