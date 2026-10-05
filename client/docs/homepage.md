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

Each photo has its own small label ("On the track", "In the stables", "In the winner's circle"), its own headline, and its own short description — these change as the photo rotates. One thing stays fixed no matter which photo is showing: a row of small flags reading **UAE · United Kingdom · France**, just above the headline — the three countries the stable actually competes in (verified against real race results — see [the entry below](#a-note-on-the-country-badge) for sourcing). The three flags are drawn directly in code (`src/components/home/Flags.tsx`), not image files, so they stay crisp at any size.

Underneath the photo, there's a thin progress bar that fills up and a row of numbered dots — visitors can click any dot to jump straight to that slide instead of waiting for it to auto-advance.

A few thoughtful details worth knowing about:
- If someone's device is set to reduce motion (an accessibility setting for people sensitive to animation), the slideshow stops auto-advancing — it still shows a photo, it just doesn't change on its own.
- On phones, taller/narrower versions of each photo are shown instead of the wide desktop versions, so the important part of each image isn't cropped out awkwardly.
- Photos aren't all loaded at once — only the one currently showing and the next one in line are loaded, to keep the page fast.

### A note on the country badge

The UAE / United Kingdom / France flags aren't guesswork — they're based on real, verifiable race results: a Group 1 win at ParisLongchamp (France), horses trained in North Yorkshire, England (UK), and a return to Dubai (UAE) mentioned by the trainer. Sourced from Thoroughbred Daily News, Racing TV, and Racing Post coverage (2026-10-05 research). If the stable's footprint ever changes, this is the one place to update it (plus the matching marquee list below).

## 2. The marquee (scrolling text)

**File:** `src/components/home/Marquee.tsx`

This is the strip of text that continuously scrolls sideways underneath the hero. It lists the actual racecourses the stable competes at, grouped by country — Meydan, Jebel Ali, Abu Dhabi, and Al Ain in the UAE; ParisLongchamp in France; Newbury, Haydock, and Beverley in the UK — scrolling in a seamless loop. In English it scrolls left; in Arabic it automatically scrolls right instead, matching the right-to-left reading direction (see [translations.md](./translations.md)). In Arabic, the UAE racecourses are shown with their real Arabic names (e.g. ميدان, العين) rather than transliterated English, since those are their actual names.

If someone's device is set to reduce motion, the marquee stops moving and just sits still instead of scrolling.
