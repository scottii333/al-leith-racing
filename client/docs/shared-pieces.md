# Shared pieces — small building blocks used in several places

[← back to the guide](./README.md)

These are small, reusable pieces that more than one part of the site relies on. None of them are a "page" or a "feature" by themselves — they're the plumbing underneath.

## Interface building blocks

**Folder:** `src/components/ui/`

- **`select.tsx`** — a dropdown menu (currently only used for the language switcher — see [header.md](./header.md))
- **`sheet.tsx`** — a panel that slides in from the edge of the screen (currently only used for the mobile hamburger menu — see [header.md](./header.md))

These are intentionally generic/unstyled-by-default building blocks; other components dress them up with the site's brand colors and fonts (see [design-system.md](./design-system.md)) rather than every feature building its own dropdown or slide-out panel from scratch.

## Site-wide helpers that wrap the whole page

**Folder:** `src/components/providers/`

- **`ThemeProvider.tsx`** — keeps track of whether the visitor is using light or dark mode, site-wide (see [design-system.md](./design-system.md))
- **`Toaster.tsx`** — the small pop-up notification system (e.g. the "coming soon" message when clicking search — see [header.md](./header.md)). These notifications are always styled in light mode, even when the rest of the site is in dark mode, so they stay easy to read.

Both are set up once, in the site's outer frame (see [entry-point-and-routing.md](./entry-point-and-routing.md)), and apply to every page automatically.

## Placeholder content

**File:** `src/components/shared/EmptySection.tsx`

A simple "nothing here yet" block used by the pages that don't have real content built yet (Calendar, News — see [entry-point-and-routing.md](./entry-point-and-routing.md)). When one of those pages gets real content designed, this placeholder gets swapped out for the real thing.

## A small code helper

**File:** `src/lib/utils.ts`

Contains one helper function (`cn`) used throughout almost every component on the site. In plain terms: it lets a component combine several style choices together and automatically resolves conflicts (for example, if two different style rules both try to set the same spacing, this makes sure the more specific one wins instead of both applying messily). This is a very common, standard tool in modern web projects — not something specific to this site.

## The WhatsApp chat button and its confirmation dialog

**Files:** `src/components/layout/WhatsAppButton.tsx`, `src/components/ui/alert-dialog.tsx`, `src/lib/contact.ts` (the phone number)

A round green WhatsApp button floats in the bottom corner of every page (bottom-right in English, bottom-left in Arabic). It gently pulses — soft rings swell out and fade like a heartbeat — to draw the eye; with reduce-motion on, the rings are removed. Tapping it doesn't jump straight out of the site and it never uses the browser's plain grey pop-up box: it opens the site's own confirmation dialog — a cream card with the same thin burgundy double border as the win cards, saying "Chat on WhatsApp?" and showing the number (+971 55 734 7459). There are two buttons: a navy "Open WhatsApp" that opens the chat in a new tab with a friendly pre-filled message, and a "Cancel" button in a soft see-through red that closes the dialog (Escape works too). To change the number, edit `src/lib/contact.ts`.

## ComingSoonButton

**File:** `src/components/shared/ComingSoonButton.tsx`

A plain button that shows the site's "We're building this — check back soon." pop-up message when clicked. It's used wherever something looks clickable but has no real destination yet — the calendar's date cards and Race card buttons, and the news stories. When a real page exists, swap the button for a link.

## HomeLink

**File:** `src/components/layout/HomeLink.tsx`

The link used for the logo in the header and the footer. On any other page it takes you to the homepage as normal. When you're *already* on the homepage, a normal link click does nothing — so this one scrolls you back to the top instead (smoothly, or instantly if the visitor has reduce-motion turned on).

## SiteLink

**File:** `src/components/shared/SiteLink.tsx` (the list of finished pages is `src/lib/live-routes.ts`)

The link used for every menu item, footer link and homepage button that points to another page of the site. If the page is built (listed in `live-routes.ts`) it opens normally. If not, the link stays in the page for search engines but clicking it shows the "We're building this — check back soon." message instead of opening an empty page. When a page is finished, add its address to `live-routes.ts` and the link starts working everywhere at once. A link to a spot on a page (like `/team#watson`) counts as live when the page itself is.

## Breadcrumb and page header

**Files:** `src/components/shared/Breadcrumb.tsx`, `src/components/shared/PageHeader.tsx`

The small "Home / This page" trail at the top of the About, Team and Achievements pages, and the block under it with the page's one main heading and a short factual lead (Team and Achievements use the whole header; About has its own introduction with the quote).

## Search dialog

**Files:** `src/components/layout/SearchTrigger.tsx`, `src/components/ui/dialog.tsx`

The magnifying-glass button in the header opens a pop-up themed like the WhatsApp one. Typing filters the site's pages as you type; picking one (or pressing Enter for the first match) closes the pop-up and goes to that page — or shows the coming-soon message if it isn't built yet. Escape or the Close button dismisses it.

## WhatsAppDialog

**File:** `src/components/layout/WhatsAppButton.tsx`

The "Chat on WhatsApp?" confirmation pop-up, now shared: the floating green button and the Contact section's WhatsApp card both open the same one, so the wording, number and Cancel/Open buttons can never drift apart.

## ContactChannels

**File:** `src/components/contact/ContactChannels.tsx`

The WhatsApp and Instagram cards, used both in the homepage Contact section and on the Contact page so they always match.
