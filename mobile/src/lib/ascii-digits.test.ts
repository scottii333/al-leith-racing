import { toAsciiDigits } from '@/lib/ascii-digits';

describe('toAsciiDigits', () => {
  it('turns Arabic-Indic and Persian digits into 0-9 and leaves the rest', () => {
    expect(toAsciiDigits('١٢٠٠')).toBe('1200');
    expect(toAsciiDigits('۰۱۲۳۴۵۶۷۸۹')).toBe('0123456789');
    expect(toAsciiDigits('12a ٣')).toBe('12a 3');
  });
});
