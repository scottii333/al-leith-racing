# Shared pieces — small building blocks used in several places

[← back to the guide](./README.md)

These are small, reusable pieces that more than one part of the site relies on. None of them are a "page" or a "feature" by themselves — they're the plumbing underneath.

## Interface building blocks

**Folder:** `src/components/ui/`

- **`select.tsx`** — a dropdown menu (currently only used for the language switcher — see [header.md](./header.md))
- **`sheet.tsx`** — a panel that slides in from the edge of the screen (currently only used for the mobile hamburger menu — see [header.md](./header.md); it scrolls inside itself when its content is taller than the screen, and its close button follows the reading direction)

These are intentionally generic/unstyled-by-default building blocks; other components dress them up with the site's brand colors and fonts (see [design-system.md](./design-system.md)) rather than every feature building its own dropdown or slide-out panel from scratch.

## Site-wide helpers that wrap the whole page

**Folder:** `src/components/providers/`

- **`ThemeProvider.tsx`** — keeps track of whether the visitor is using light or dark mode, site-wide (see [design-system.md](./design-system.md))
- **`Toaster.tsx`** — the small pop-up notification system (for example the message shown if a link points at a page that isn't built yet). These notifications are always styled in light mode, even when the rest of the site is in dark mode, so they stay easy to read.

Both are set up once, in the site's outer frame (see [entry-point-and-routing.md](./entry-point-and-routing.md)), and apply to every page automatically.

## A small code helper

**File:** `src/lib/utils.ts`

Contains one helper function (`cn`) used throughout almost every component on the site. In plain terms: it lets a component combine several style choices together and automatically resolves conflicts (for example, if two different style rules both try to set the same spacing, this makes sure the more specific one wins instead of both applying messily). This is a very common, standard tool in modern web projects — not something specific to this site.

## The WhatsApp chat button and its confirmation dialog

**Files:** `src/components/layout/WhatsAppButton.tsx`, `src/components/ui/alert-dialog.tsx`, `src/lib/contact.ts` (the phone number)

A round green WhatsApp button floats in the bottom corner of every page (bottom-right in English, bottom-left in Arabic). It gently pulses — soft rings swell out and fade like a heartbeat — to draw the eye; with reduce-motion on, the rings are removed. Tapping it doesn't jump straight out of the site and it never uses the browser's plain grey pop-up box: it opens the site's own confirmation dialog — a cream card with the same thin burgundy double border as the win cards, saying "Chat on WhatsApp?" and showing the number (+971 55 734 7459). There are two buttons: a navy "Open WhatsApp" that opens the chat in a new tab with a friendly pre-filled message, and a "Cancel" button in a soft see-through red that closes the dialog (Escape works too). To change the number, edit `src/lib/contact.ts`.

## ComingSoonButton

**File:** `src/components/shared/ComingSoonButton.tsx`

A plain button that shows the site's "We're building this — check back soon." pop-up message when clicked. Nothing on the site uses it right now (every button has a real job), but it is kept on purpose for later: use it wherever something should look clickable before its real destination exists, then swap it for a link when the page is ready.

## HomeLink

**File:** `src/components/layout/HomeLink.tsx`

The link used for the logo in the header and the footer. On any other page it takes you to the homepage as normal. When you're *already* on the homepage, a normal link click does nothing — so this one scrolls you back to the top instead (smoothly, or instantly if the visitor has reduce-motion turned on).

**The same goes for every page, not just the homepage:** pressing a link to the page you are already on — its own menu item, its footer link, the logo on the homepage — glides back to the top of that page instead of doing nothing, and the opening animation does not play (the page hasn't changed). It works in the phone menu too (the menu closes first), and if the address ends in a "#section", that part is dropped. A link to a spot on the same page (like the contents list on the legal pages) still goes to that spot. The behaviour lives in `src/components/layout/GateOnNavigation.tsx`, using `src/lib/scroll.ts`.

## SiteLink

**File:** `src/components/shared/SiteLink.tsx` (the list of finished pages is `src/lib/live-routes.ts`)

The link used for every menu item, footer link and homepage button that points to another page of the site. If the page is built (listed in `live-routes.ts`) it opens normally. If not, the link stays in the page for search engines but clicking it shows the "We're building this — check back soon." message instead of opening an empty page. When a page is finished, add its address to `live-routes.ts` and the link starts working everywhere at once. A link to a spot on a page (like `/team#watson`) or with extra details after a "?" (like `/contact?topic=media`) counts as live when the page itself is.

## Page header

**File:** `src/components/shared/PageHeader.tsx`

The block at the top of the Achievements page with the page's one main heading and a short factual lead (the About page has its own introduction with the quote, and the Team page its own title block). The inner pages don't show a "Home / …" breadcrumb trail — the header menu and the logo already lead back home.

## Search dialog

**Files:** `src/components/layout/SearchTrigger.tsx`, `src/components/ui/dialog.tsx`, `src/lib/search-index.ts`, `src/lib/search-match.ts`

The magnifying-glass button in the header opens a pop-up themed like the WhatsApp one. It searches the pages, race reports, wins and team (horses are hidden for now), and each result opens the exact spot on its page. See [search.md](./search.md) for how it works.

## WhatsAppDialog

**File:** `src/components/layout/WhatsAppButton.tsx`

The "Chat on WhatsApp?" confirmation pop-up, now shared: the floating green button and the Contact section's WhatsApp card both open the same one, so the wording, number and Cancel/Open buttons can never drift apart.

## ContactChannels

**File:** `src/components/contact/ContactChannels.tsx`

The WhatsApp and Instagram cards, used both in the homepage Contact section and on the Contact page so they always match.

## Forms that email the stable

**Files:** `src/components/shared/FormParts.tsx`, `src/components/shared/useStableForm.ts`, `src/components/shared/RecaptchaCheckbox.tsx`

What the Contact form and the [account deletion form](./delete-account-page.md) have in common, written once so they always look and behave the same:

- **`FormParts.tsx`** — the look of a text box, its label, the red message under it, the "couldn't send" note, the Send button, and the two guards against robots (Google's box, or the hidden box when there is no Google key).
- **`useStableForm.ts`** — checks what was typed, sends it, shows "Sending…", and puts a mistake the server finds on its field. Each form only brings its own fields and words.
- **`RecaptchaCheckbox.tsx`** — draws Google's "I'm not a robot" box, shrunk on very narrow phones.

## "Talk to the stable"

**File:** `src/components/shared/ContactCta.tsx` (words in the translation files under `contactCta`)

The closing block at the bottom of the About, Team and Achievements pages: a "Talk to the stable" heading, one line ("Questions about the horses, racing or the stable go through the contact page.") and a "Contact the stable" button that opens the Contact page. It fades in softly when it scrolls into view. Every new inner page should end with it.

`src/components/shared/Reveal.tsx` (the soft fade-in) takes an optional `margin` saying how far into the screen a block must come before it appears; the Team page's cards use a later point so they appear the way the Featured Wins cards do.

