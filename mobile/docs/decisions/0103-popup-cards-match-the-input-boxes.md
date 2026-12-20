# 0103 — Popup cards have the fill and the edge of the input boxes

**State:** Accepted (owner, 2026-12-20)   **Date:** 2026-12-20   **Replaces:** the popup part of [0009](./0009-liquid-glass.md)   **Related:** [0070](./0070-filled-input-fields.md), rule R30

**In plain words:** the card that opens under a choice, year, date or time box used to be see-through Liquid Glass on new iPhones and plain white elsewhere. The owner asked for it to look like the box it comes from: the same fill and the same thin edge. Now the box and its card read as one family, on every phone, in light and dark.

## What we decided
- The card uses the `field` fill and a 1-point `field-edge` line, the colours of the typing boxes (decision 0070).
- The edge is a separate layer drawn over the card, so it takes no room from the rows and no list starts to scroll by a hair.
- The chosen row keeps its check. A chosen tile gets a faint tint of the text colour (it used the fill itself, which would now vanish).
- Only the cards that open from a box change. The Use Face ID question and other dialogs stay Liquid Glass; the "…" menus, alerts and the photo picker are the system's own.

## Pros
- Box and card match, and light and dark both come from existing colours.
- The same look on every phone, so one thing less to test.
- No glass over text on a busy photo behind the card.

## Cons
- New iPhones lose the see-through card the owner chose on 2026-12-19.
- Fill and page are close in colour, so the edge and the shadow separate the card from the page.

## Reconsider when
A card needs to float over a photo where its edge is not enough.
