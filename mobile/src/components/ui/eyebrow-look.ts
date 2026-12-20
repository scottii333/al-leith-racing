/* eslint-disable no-restricted-syntax -- The one place allowed to write letter spacing. */
export type EyebrowSpacing = 'wider' | 'widest';

/**
 * Letter spacing pulls joined Arabic letters apart and capitals do not exist in Arabic, so
 * Arabic gets neither. The full class names stay in the code so NativeWind can find them.
 */
export function eyebrowClasses(spacing: EyebrowSpacing, rightToLeft: boolean) {
  if (rightToLeft) return '';
  return spacing === 'wider' ? 'uppercase tracking-wider' : 'uppercase tracking-widest';
}
