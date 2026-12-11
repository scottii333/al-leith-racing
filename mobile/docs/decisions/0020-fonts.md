# 0020 — Fraunces for titles, the phone's own font for text

**State:** Accepted (the owner approved the Home design with Fraunces titles, 2026-11-06)   **Date:** 2026-11-06

**In plain words:** titles (the stable's name, section titles, big numbers, race headlines) use Fraunces, the website's display font, so the app feels like the same brand. All other text uses the phone's own font: San Francisco on iPhone and Roboto on Android.

## What we decided
- **Fraunces** (one weight, bold) from `@expo-google-fonts/fraunces`, loaded when the app starts. Only that one font file is imported (`@expo-google-fonts/fraunces/700Bold`): importing from the package's front door would put all 18 of its font files (1.4 MB) in the app. The semi-bold weight was loaded but never used, and was removed on 2026-12-11. The launch picture stays up until it is ready, so titles never flash in another font. If it fails to load, the app opens with the phone's font.
- **Body text stays the phone's font**, not Geist (the website's body font). The approved preview showed Geist on iPhone; this is the one difference.

## Pros
- Titles match the website's brand.
- The phone's own font reads best at small sizes, follows the person's text-size setting perfectly, and costs nothing to load.
- Android and iPhone each look native for everyday text.

## Cons and risks
- Two font files ship with the app (a few hundred KB).
- Body text differs slightly from the website (Geist there, San Francisco or Roboto here).

## Other options we turned down
- **Geist for body text too:** closer to the website, but one more font to load, and less native on each phone.
- **Embedding the font at build time** (config plugin): no load step, but a rebuild for every font change and different font names on iPhone and Android.

## Reconsider when
The owner wants body text to match the website exactly, or the app moves to fonts built into the binary for a faster start.
