import { fitsTwoToARow } from '@/components/ui/pair-fit';

describe('fitsTwoToARow', () => {
  it('puts two boxes in a row on ordinary phones at normal text size', () => {
    expect(fitsTwoToARow({ fontScale: 1, width: 375 })).toBe(true);
    expect(fitsTwoToARow({ fontScale: 1, width: 390 })).toBe(true);
    expect(fitsTwoToARow({ fontScale: 1, width: 440 })).toBe(true);
  });

  it('goes one per row on the smallest phones', () => {
    expect(fitsTwoToARow({ fontScale: 1, width: 320 })).toBe(false);
    expect(fitsTwoToARow({ fontScale: 1, width: 360 })).toBe(false);
  });

  it('goes one per row when the text is raised on a normal phone', () => {
    expect(fitsTwoToARow({ fontScale: 1.3, width: 390 })).toBe(false);
    expect(fitsTwoToARow({ fontScale: 2, width: 440 })).toBe(false);
  });

  it('keeps two to a row at a raised size only on the widest phones', () => {
    expect(fitsTwoToARow({ fontScale: 1.3, width: 440 })).toBe(true);
  });

  it('never needs less room for a text size below normal', () => {
    expect(fitsTwoToARow({ fontScale: 0.8, width: 360 })).toBe(false);
  });

  it('falls back sooner in Arabic', () => {
    expect(fitsTwoToARow({ fontScale: 1, width: 390, arabic: true })).toBe(false);
    expect(fitsTwoToARow({ fontScale: 1, width: 440, arabic: true })).toBe(true);
  });

  it('only gets harder as the text grows', () => {
    const fits = [1, 1.15, 1.3, 1.6, 2].map((fontScale) =>
      fitsTwoToARow({ fontScale, width: 430 }),
    );
    expect(fits).toEqual([...fits].sort((a, b) => Number(b) - Number(a)));
  });
});
