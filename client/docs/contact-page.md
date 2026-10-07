# The Contact page

[← back to the guide](./README.md)

**Address:** `/en/contact` (and `/ar/contact`)
**Files:** `src/app/[locale]/contact/page.tsx` (the page), `src/components/contact/` (the form and its pieces), `src/lib/contact-schema.ts` (the rules for each field)

## What a visitor sees

A framed form on the left (it stays in view on wide screens while you scroll) and, on the right: WhatsApp and Instagram cards, a short "What happens next" list (we read it → we reply within a day → we take it from there), and a framed photo inviting people to visit the stables. All input boxes have solid dark-navy borders; mistakes are shown underneath in bright red (deliberately not the burgundy brand red, so they're unmistakable). Once a valid number is typed, the form shows it back in full international format ("Check if the number is correct: +971 58 865 9313") so people can spot a typo.

The form asks for:

| Field | Notes |
|---|---|
| Full name | 2–80 characters |
| Email address | Must look like a real email |
| Mobile number | A **searchable country list** (flag + calling code; type a country name or code like "44" to find it) next to the number box. The number is checked against the chosen country, so a wrong-length UAE or UK number is refused. It's formatted as you type for countries that have a standard layout |
| WhatsApp connected? | A yes/no switch (yes by default) so the stable knows whether to reply on WhatsApp |
| Concern | What the message is about: buying or investing in a horse, training and horse care, visiting the stables, partnership or sponsorship, media and press, or something else |
| Message | 10–1000 characters, with a live counter ("12 / 1000") |

If something is missing or wrong, a red message appears under that field and the first problem is highlighted. After a successful send, a short burst of confetti in the brand colours (navy, olive, burgundy, sand) shoots in from both sides and the form is replaced by a thank-you note with a "Send another message" button. The page then glides smoothly all the way up to the very top of Contact Us (an instant jump with "reduce motion" on), so the visitor starts from the top and always sees the thank-you and the confetti, even after sending from the bottom of a long form on a phone. People who turn off animations on their device see the thank-you without confetti. The confetti code (`src/lib/animations/celebrate.ts`, using the small `canvas-confetti` library) only downloads at that moment, so it never slows the page down.

## Sending (not connected yet)

For now the form is **front end only**: when every field passes its check, the form simply accepts it and shows the thank-you message. Nothing is emailed or stored yet.

Still to do when sending is added: deliver the message to the stable (e.g. by email), check every field again on the server (never trust the browser alone), and add spam protection (a hidden "bots only" field, a minimum fill time, a per-address limit, an optional "I'm not a robot" box). A first version of that server code is saved in a git stash named "contact backend for later" — `git stash list` shows it.

## Notes for later

- The country list, names and flags: the names come from the browser's built-in country names (so they appear in Arabic automatically). Flags are small image files in `public/flags/`. Phone checking uses the `libphonenumber-js` library.
- The page also tells search engines it is a Contact page (structured data) for Al Leith Racing, with the WhatsApp number and Instagram, plus a breadcrumb trail.
- The "Contact Us" menu link, the footer link, the search result and the homepage "Contact page" button all open this page. It's the first page listed in `src/lib/live-routes.ts`.
