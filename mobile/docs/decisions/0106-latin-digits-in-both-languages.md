# 0106 — Digits 0-9 in both languages

**State:** Accepted (owner, 2026-12-20)   **Date:** 2026-12-20   **Related:** rule R16, [translations.md](../translations.md)

**In plain words:** numbers and dates in Arabic use the digits 0 to 9, the same as in English. Before, counts used 0-9 but dates and thousands marks followed the phone, so some phones mixed two kinds of digits on one screen.

## What we decided
- Every number and date shows digits 0-9 in both languages (the usual choice for Arabic in the UAE, as in the CLDR locale data for ar-AE).
- Dates use the Gregorian calendar in Arabic.
- One function, `intlLocale` in `src/lib/intl-locale.ts`, turns the app's language into the locale text. No screen builds its own.
- Counts written with `String(count)` stay as they are: they were already 0-9.

## Pros
- One look on every phone, and no mixed digits on one screen.
- One place to change if the owner ever wants Arabic-Indic digits.

## Cons
- Arabic readers who prefer Arabic-Indic digits do not get them.

## Other options we turned down, and why
- Follow the phone's setting: the result differs from phone to phone and mixes with the counts.
- Arabic-Indic digits everywhere: would need every count rewritten and risks mistakes when numbers are typed on a Western keyboard.

## Reconsider when
The owner asks for Arabic-Indic digits, or a store reviewer or user study shows they are expected.
