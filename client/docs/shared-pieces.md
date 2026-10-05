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

A simple "nothing here yet" block used by all six pages that don't have real content built yet (About, Team, Achievements, Calendar, News, Contact — see [entry-point-and-routing.md](./entry-point-and-routing.md)). When one of those pages gets real content designed, this placeholder gets swapped out for the real thing.

## A small code helper

**File:** `src/lib/utils.ts`

Contains one helper function (`cn`) used throughout almost every component on the site. In plain terms: it lets a component combine several style choices together and automatically resolves conflicts (for example, if two different style rules both try to set the same spacing, this makes sure the more specific one wins instead of both applying messily). This is a very common, standard tool in modern web projects — not something specific to this site.

## The WhatsApp chat button and its confirmation dialog

**Files:** `src/components/layout/WhatsAppButton.tsx`, `src/components/ui/alert-dialog.tsx`, `src/lib/contact.ts` (the phone number)

A round green WhatsApp button floats in the bottom corner of every page (bottom-right in English, bottom-left in Arabic). It gently pulses — soft rings swell out and fade like a heartbeat — to draw the eye; with reduce-motion on, the rings are removed. Tapping it doesn't jump straight out of the site and it never uses the browser's plain grey pop-up box: it opens the site's own confirmation dialog — a cream card with the same thin burgundy double border as the win cards, saying "Chat on WhatsApp?" and showing the number (+971 55 734 7459). There are two buttons: a navy "Open WhatsApp" that opens the chat in a new tab with a friendly pre-filled message, and a "Cancel" button in a soft see-through red that closes the dialog (Escape works too). To change the number, edit `src/lib/contact.ts`.
