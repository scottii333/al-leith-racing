/* eslint-disable no-restricted-syntax -- The test names the exact classes it expects. */
import { eyebrowClasses } from './eyebrow-look';

describe('eyebrowClasses', () => {
  it('keeps the capitals and spacing in English', () => {
    expect(eyebrowClasses('widest', false)).toBe('uppercase tracking-widest');
    expect(eyebrowClasses('wider', false)).toBe('uppercase tracking-wider');
  });

  it('drops capitals and spacing in Arabic so the letters stay joined', () => {
    expect(eyebrowClasses('widest', true)).toBe('');
    expect(eyebrowClasses('wider', true)).toBe('');
  });
});
