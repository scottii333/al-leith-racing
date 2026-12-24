# The entry point & how pages are organized

[← back to the guide](./README.md)

## The outer frame

**File:** `src/app/[locale]/layout.tsx`

This is the one file that wraps around *every single page* on the site. Think of it like a picture frame that never changes — only the picture inside it changes depending on which page you're viewing.

Every time someone visits any page, this file:
- Loads the three fonts used across the site (a serif font for headings, a clean sans-serif for body text, and a monospace font for things like dates/numbers)
- Checks the web address is a real page and not a typo
- Sets the page to read left-to-right (English) or right-to-left (Arabic)
- Shows the starting-gate loading animation (first visit only — see [loading-screen.md](./loading-screen.md))
- Shows the header at the top (see [header.md](./header.md))
- Shows whichever page content belongs on that URL
- Shows the footer at the bottom (see [footer.md](./footer.md))
- Shows little pop-up notifications ("toasts") when something needs to tell the visitor something, like "this feature is coming soon"

One more file sits alongside it and applies to every page the same way: a fade-in animation that plays whenever someone navigates to a new page — see [page-loading-and-transitions.md](./page-loading-and-transitions.md).

## The traffic director

**File:** `src/proxy.ts`

Before a visitor even reaches a page, this file checks their web address. **The bare address `al-leithracing.com` is the English homepage itself** (owner's choice, 30 November 2026): it shows the page directly, for every visitor, and `al-leithracing.com/en` moves permanently (308) to it. Google only gives a site its name (the "Al Leith Racing" above a result) from the homepage at the top of the domain, never from a folder like `/en` ([Google's site-name guide](https://developers.google.com/search/docs/appearance/site-names)). The bare address never picks a language by itself: Google advises against that, and a visitor coming back from the Arabic pages could otherwise never reach English. Every other page keeps `/en` or `/ar` in its address.

Every real page written without a language (`/contact`, `/achievements`, …, listed in `src/proxy.ts`) moves permanently to `/en/contact`, so Google counts those short addresses for the English page and drops them (the search report showed Google had listed `/contact` and `/achievements` that way). A visitor whose browser asks for Arabic is still sent to `/ar`, and that move stays temporary because it depends on who is asking. An address that is not a real page is never moved permanently. `tests/e2e/root-redirect.spec.ts` checks all of this.

**The app address.** When the address is `app.al-leithracing.com`, the traffic director follows different rules: `/` goes to `/en` or `/ar`, those two show the app page, and any other address goes to the same address on the website. The app page also has its own frame, `src/app/members-app/[locale]/layout.tsx`, without the website's header and footer. See [members-app-page.md](./members-app-page.md).

## The list of pages

| Page | Web address | File | Status |
|---|---|---|---|
| Homepage | `/` (English) or `/ar` | `src/app/[locale]/page.tsx` | **Has real content** — see [homepage.md](./homepage.md) |
| About | `/en/about` | `src/app/[locale]/about/page.tsx` | Built — see [about-page.md](./about-page.md) |
| Team | `/en/team` | `src/app/[locale]/team/page.tsx` | Built — see [team-page.md](./team-page.md) |
| Leith Jumping | `/en/leith-jumping` | `src/app/[locale]/leith-jumping/page.tsx` | Built — see [leith-jumping-page.md](./leith-jumping-page.md) |
| Achievements | `/en/achievements` | `src/app/[locale]/achievements/page.tsx` | Built — see [achievements-page.md](./achievements-page.md) |
| Calendar | `/en/calendar` | `src/app/[locale]/calendar/page.tsx` | The upcoming UAE race days, one day at a time, and a link to every win ([calendar-page.md](./calendar-page.md)) |
| News | `/en/news` | `src/app/[locale]/news/page.tsx` | A race report for every win ([news-page.md](./news-page.md)) |
| Contact | `/en/contact` | `src/app/[locale]/contact/page.tsx` | Built — see [contact-page.md](./contact-page.md) |
| Terms & Conditions | `/en/terms` | `src/app/[locale]/terms/page.tsx` | Built — see [legal-pages.md](./legal-pages.md) |
| Privacy Policy | `/en/privacy` | `src/app/[locale]/privacy/page.tsx` | Built — see [legal-pages.md](./legal-pages.md) |
| Cookies Policy | `/en/cookies` | `src/app/[locale]/cookies/page.tsx` | Built — see [legal-pages.md](./legal-pages.md) |
| Delete your account | `/en/delete-account` | `src/app/[locale]/delete-account/page.tsx` | Built — see [delete-account-page.md](./delete-account-page.md) |

The first eight pages are linked from the header menu (see [header.md](./header.md)); the last four (Terms, Privacy, Cookies, Delete your account) are linked from the footer instead (see [footer.md](./footer.md)) — that's a deliberate, common pattern: legal pages don't need to compete for space in the main menu.

## Other files that live outside the "every page" folder

- `src/app/manifest.ts` — tells phones/browsers how to treat this site if someone "installs" it like an app (the name, icon, and colors used)
- `src/app/favicon.ico`, `icon.png`, `apple-icon.png` — the little icon shown in a browser tab or home screen; these don't need any code pointing to them, the browser finds them automatically by filename
