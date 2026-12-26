import { onlyDigits, toAsciiDigits } from '@/lib/ascii-digits';

describe('toAsciiDigits', () => {
  it('turns Arabic-Indic and Persian digits into 0-9 and leaves the rest', () => {
    expect(toAsciiDigits('١٢٠٠')).toBe('1200');
    expect(toAsciiDigits('۰۱۲۳۴۵۶۷۸۹')).toBe('0123456789');
    expect(toAsciiDigits('12a ٣')).toBe('12a 3');
  });
});

describe('onlyDigits', () => {
  it('keeps the digits of either script as 0-9 and drops everything else', () => {
    expect(onlyDigits('١٦٠٠')).toBe('1600');
    expect(onlyDigits('۱۶۰۰ m')).toBe('1600');
    expect(onlyDigits('1,6۰0')).toBe('1600');
    expect(onlyDigits('متر')).toBe('');
  });
});
