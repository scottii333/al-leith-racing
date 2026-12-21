import { hostRelative, wheelPlacement, type WheelAnchor } from './wheel-placement';

const SCREEN = { width: 402, height: 874 };
const BOX: WheelAnchor = { x: 16, y: 330, width: 177, height: 48 };
const BASE = {
  anchor: BOX,
  screen: SCREEN,
  topInset: 0,
  bottomInset: 0,
  cardHeight: 204,
  gap: 8,
  rightToLeft: false,
};

describe('wheelPlacement', () => {
  it('puts the card right under the box, as on the canvas', () => {
    expect(wheelPlacement(BASE)).toEqual({
      start: 16,
      top: 386,
      bottom: 874 - 322,
      height: 204,
      above: false,
    });
  });

  it('opens above the box when there is no room below', () => {
    const low = { ...BASE, anchor: { ...BOX, y: 700 } };
    const placed = wheelPlacement(low);
    expect(placed.above).toBe(true);
    expect(placed.top + placed.height).toBe(692);
  });

  it('hangs an upper card from the gap above its box, however tall the card turns out to be', () => {
    const low = { ...BASE, anchor: { ...BOX, y: 700 }, cardHeight: 331 };
    const placed = wheelPlacement(low);
    expect(placed.above).toBe(true);
    // A month with five week rows is 44 shorter than the declared card: its bottom edge must still sit 8 above the box.
    for (const real of [331, 287, 120]) {
      const cardTop = SCREEN.height - placed.bottom - real;
      expect(cardTop + real).toBe(700 - 8);
    }
  });

  it('keeps clear of the keyboard or the home bar', () => {
    const typing = wheelPlacement({ ...BASE, anchor: { ...BOX, y: 500 }, bottomInset: 336 });
    expect(typing.above).toBe(true);
    expect(typing.top + typing.height).toBeLessThanOrEqual(492);
  });

  it('shortens the card instead of covering the box when neither side has room', () => {
    const anchor = { ...BOX, y: 100 };
    const tight = wheelPlacement({ ...BASE, anchor, screen: { width: 402, height: 300 } });
    expect(tight.height).toBe(144);
    expect(tight.top).toBe(anchor.y + anchor.height + 8);
  });

  it('counts from the right edge in Arabic, so the card stays under its own box', () => {
    const placed = wheelPlacement({ ...BASE, rightToLeft: true });
    expect(placed.start).toBe(402 - 16 - 177);
  });

  it('keeps the card inside the screen sideways', () => {
    const edge = wheelPlacement({ ...BASE, anchor: { ...BOX, x: 300 } });
    expect(edge.start).toBe(402 - 177);
  });

  it('lines a wider card up with the start edge of its box', () => {
    const wide = wheelPlacement({ ...BASE, cardWidth: 320 });
    expect(wide.start).toBe(16);
    // In Arabic the card's right edge meets the box's right edge, so it is pushed in from the screen's left.
    const arabic = wheelPlacement({ ...BASE, cardWidth: 320, rightToLeft: true });
    expect(arabic.start).toBe(402 - 320);
    const room = wheelPlacement({
      ...BASE,
      anchor: { ...BOX, x: 200 },
      cardWidth: 320,
      rightToLeft: true,
    });
    expect(room.start).toBe(402 - (200 + 177 - 320) - 320);
  });

  it('keeps a wide card inside the screen sideways', () => {
    const edge = wheelPlacement({ ...BASE, cardWidth: 320, anchor: { ...BOX, x: 209 } });
    expect(edge.start).toBe(402 - 320);
  });
});

describe('hostRelative', () => {
  it('measures from the host corner, so a sheet 68 lower than the screen does not shift the card', () => {
    const sheetTop = 68;
    const host = { x: 0, y: sheetTop };
    const box = { x: 16, y: 330 + sheetTop, width: 177, height: 48 };
    const mine = hostRelative(box, host);
    expect(mine).toEqual({ ...box, y: box.y - sheetTop });
    const placed = wheelPlacement({ ...BASE, anchor: mine, screen: { width: 402, height: 806 } });
    expect(placed).toMatchObject({ start: 16, top: 386, height: 204, above: false });
  });

  it('leaves a box alone when the host starts at the window corner', () => {
    expect(hostRelative(BOX, { x: 0, y: 0 })).toEqual(BOX);
  });
});
