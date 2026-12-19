import tokens from './tokens.json';

type Colors = Record<string, string>;

/** Brightness of a colour as the eye sees it, from 0 (black) to 1 (white). */
function brightness(hex: string): number {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
  const [red = 0, green = 0, blue = 0] = channels.map((value) =>
    value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** How easy two colours are to tell apart: 1 is identical, 21 is black on white. */
function contrast(first: string, second: string): number {
  const [light, dark] = [brightness(first), brightness(second)].sort((a, b) => b - a);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}

const schemes: [string, Colors][] = [
  ['light', tokens.colors.light],
  ['dark', tokens.colors.dark],
];

describe('colours', () => {
  it('has the same colour names in light and dark', () => {
    expect(Object.keys(tokens.colors.dark).sort()).toEqual(Object.keys(tokens.colors.light).sort());
  });

  describe.each(schemes)('%s theme is readable', (_name, colors) => {
    const get = (key: string) => colors[key] ?? '';

    it.each([
      ['foreground', 'background'],
      ['muted', 'background'],
      ['primary', 'background'],
      ['error', 'background'],
      ['on-primary', 'primary'],
      ['hero-button-text', 'hero-button'],
      ['foreground', 'surface'],
      ['muted', 'surface'],
      ['muted', 'tint'],
      ['foreground', 'field'],
      ['muted', 'field'],
      ['muted', 'locked'],
      ['on-gold', 'gold'],
      ['on-badge', 'badge'],
    ])('%s text on %s is at least 4.5 to 1 (WCAG AA)', (text, behind) => {
      expect(contrast(get(text), get(behind))).toBeGreaterThanOrEqual(4.5);
    });

    it('box edges stand out from the page at least 3 to 1', () => {
      expect(contrast(get('border'), get('background'))).toBeGreaterThanOrEqual(3);
    });

    it.each([
      ['field-edge', 'field'],
      ['field-edge', 'background'],
      ['field-edge', 'surface'],
      ['primary', 'field'],
      ['error', 'field'],
    ])('%s edge on %s is at least 3 to 1 (WCAG 1.4.11)', (edge, behind) => {
      expect(contrast(get(edge), get(behind))).toBeGreaterThanOrEqual(3);
    });
  });
});

describe('sizes', () => {
  it('keeps every tappable control at least 44 points tall', () => {
    expect(tokens.size.touch).toBeGreaterThanOrEqual(44);
    expect(tokens.size.control).toBeGreaterThanOrEqual(tokens.size.touch);
  });

  it('keeps the form at least as wide as the biggest phone, so it never narrows a phone', () => {
    expect(tokens.size.form).toBeGreaterThanOrEqual(440);
  });
});
