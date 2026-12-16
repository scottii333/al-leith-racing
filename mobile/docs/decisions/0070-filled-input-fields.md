# 0070 — Boxes you type in get a soft fill and a thin edge

**State:** Accepted (owner's choice, 2026-12-15). Step 1 built the same day: the form boxes. Step 2 built 2026-12-16: the search bars, the comment box and New update's caption box (issue #239)   **Date:** 2026-12-15

**In plain words:** the boxes people type in used to be white capsules (fully rounded ends) with a dark navy outline, which looked heavy and like a website form. Now they are soft sand-coloured boxes (deep navy in dark mode) with a thin grey-blue edge and gently rounded corners, like the boxes in Apple's and Google's own apps. The owner compared two looks on the design canvas on 15 December and chose option A, "Filled rounded box with a soft edge".

## What we decided

- **The box:** a soft fill (new colour `field`: warm sand in light, deep navy in dark), a 1-point edge (new colour `field-edge`: grey-blue in light, slate blue in dark), corners of 16 points (`rounded-lg`) with Apple's smooth corner curve, at least 48 points tall (`min-h-control`), and no shadow.
- **The name stays above the box,** never only as a hint inside it, because a hint disappears as soon as someone types. **Search boxes are the exception:** like the phone's own search field, they show a hint inside ("Search") and give screen readers a name instead, because the hint and where the box sits already say what it is for.
- **Space inside the box:** the words now start 16 points from the edge (`px-md`) instead of 24 (`px-lg`). The old 24 kept words clear of the capsule's round ends; with 16-point corners that room is not needed, and 16 is the inner space Material's text fields use. It also leaves more room for words on the smallest phones, in Arabic and with larger text.
- **While typing:** the edge turns to the main colour (`primary`) and a second 1-point line appears just outside it, about 2 points in all. It is drawn as a shadow, so nothing on the screen moves.
- **When something is wrong:** the same edge and outer line in red (`error`), with the message under the box as before.
- **When a box cannot be changed:** it is faded to 40%, like a disabled button.
- **One shared piece:** `src/components/ui/field-box.ts` gives the classes and the outer line, so every box looks the same and a later change is made once ([shared-pieces.md](../shared-pieces.md)).
- **Step 1 (this change):** the typing box (TextField, used by Sign in and every form), the date and time box, the Horse box in Add a race and the search in the horse picker.
- **Step 2 (built 2026-12-16, [issue #239](https://github.com/scottii333/al-leith-racing/issues/239)):** the search bars, the Community search (moved onto the shared search bar), the comment box and New update's caption box.

## Contrast (measured)

The fill alone is too close to the page to be seen by everyone: 1.13 to 1 in light and 1.23 to 1 in dark. The edge is what makes the box findable. Accessibility rules ask for at least 3 to 1 for the parts that show where a control is ([WCAG 2.2, 1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)).

| Edge against | Light | Dark |
|---|---|---|
| The box's fill | 3.35 to 1 | 3.32 to 1 |
| The page | 3.78 to 1 | 4.10 to 1 |

These numbers are checked on every change by `src/constants/tokens.test.ts`, together with the typed words and hints on the fill (at least 4.5 to 1).

## Options we compared

**A. Filled rounded box with a soft edge (chosen).**

- Pros: calm and modern, close to the boxes in Apple's and Google's own apps, so it feels native on both phones. The thin edge passes the 3 to 1 rule while staying light. Square-ish corners leave more room for words than a capsule, which helps in Arabic and with larger text.
- Cons: one more pair of colours to look after. The edge is quieter than the old navy outline, so the typing state must stay clearly different (it does: navy edge plus outer line).

**B. Filled capsule with no edge (not chosen).**

- Pros: the cleanest look, the same shape as our buttons.
- Cons: with no edge, the only thing showing the box is the fill, at 1.13 to 1 in light. That fails WCAG 1.4.11: Figure 34 of the W3C's Understanding page above says a text box with no border, marked only by its background colour, "must have a 3:1 contrast ratio to the adjacent background". People with low vision would not find the box. A capsule also looks like a button, so people may not see they can type in it.

## Sources

- [Material Design 3, Text fields](https://m3.material.io/components/text-fields/overview): Google's two text-field styles, "filled" and "outlined"; ours is a filled box that also keeps a full thin outline.
- [Apple Human Interface Guidelines, Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields): "Because placeholder text disappears when people start typing, it can also be useful to include a separate label describing the field", which is why our name stays above the box.
- [Apple, `tertiarySystemFill`](https://developer.apple.com/documentation/uikit/uicolor/tertiarysystemfill): "Use this color to fill large shapes, such as input fields, search bars, or buttons." Our `field` colour plays the same role in the brand's own sand and navy.
- [WCAG 2.2, Understanding 1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html): at least 3 to 1 for the edge that shows where a control is.

## Reconsider when

- Step 2 shows that a search bar needs a different look (for example, inside a header).
- Apple or Google change their own text-field look in a way people would expect to see.
- A colour in the brand changes: the contrast test then says at once whether the edge still passes.
