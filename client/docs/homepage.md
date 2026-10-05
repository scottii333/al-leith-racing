# The homepage

[← back to the guide](./README.md)

**File:** `src/app/[locale]/page.tsx`
**Web address:** `/en` or `/ar`

The homepage is currently the only page on the site with real content. It's made of two pieces, stacked top to bottom:

## 1. The hero slideshow

**File:** `src/components/home/Hero.tsx`

This is the big, full-width image area at the top of the homepage with a headline, a short description, and two buttons ("View race calendar" and "Our story"). It automatically cycles through three photos every 4.5 seconds:

1. **Racing** — horses on the track
2. **Trainer** — training/care
3. **Champion** — a winning moment

Underneath the photo, there's a thin progress bar that fills up and a row of numbered dots — visitors can click any dot to jump straight to that slide instead of waiting for it to auto-advance.

A few thoughtful details worth knowing about:
- If someone's device is set to reduce motion (an accessibility setting for people sensitive to animation), the slideshow stops auto-advancing — it still shows a photo, it just doesn't change on its own.
- On phones, taller/narrower versions of each photo are shown instead of the wide desktop versions, so the important part of each image isn't cropped out awkwardly.
- Photos aren't all loaded at once — only the one currently showing and the next one in line are loaded, to keep the page fast.

## 2. The marquee (scrolling text)

**File:** `src/components/home/Marquee.tsx`

This is the strip of text that continuously scrolls sideways underneath the hero — a list of short phrases/values scrolling in a seamless loop. In English it scrolls left; in Arabic it automatically scrolls right instead, matching the right-to-left reading direction (see [translations.md](./translations.md)).

If someone's device is set to reduce motion, the marquee stops moving and just sits still instead of scrolling.
