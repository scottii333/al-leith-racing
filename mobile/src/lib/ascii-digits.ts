const ARABIC_INDIC = 0x0660;
const EASTERN_ARABIC = 0x06f0;

/** Writes Arabic-Indic and Persian digits as 0-9, so a number typed on an Arabic keyboard is a number. */
export function toAsciiDigits(value: string): string {
  return value.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (digit) => {
    const code = digit.charCodeAt(0);
    return String(code - (code >= EASTERN_ARABIC ? EASTERN_ARABIC : ARABIC_INDIC));
  });
}

/** For number boxes: the digits are turned into 0-9 before the rest is dropped, so none is lost. */
export function onlyDigits(value: string): string {
  return toAsciiDigits(value).replace(/\D/g, '');
}
