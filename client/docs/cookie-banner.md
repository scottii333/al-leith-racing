# The cookie notice

[← back to the guide](./README.md)

**Files:** `src/components/layout/CookieBanner.tsx` (the notice), `src/components/layout/CookieSettingsButton.tsx` (the footer's "Cookie notice"), `src/lib/cookie-consent.ts` (remembers that it was closed), words in the translation files under `cookieBanner`

## What it does

The first time someone visits, a small old-money-styled card appears in the bottom corner (bottom left in English, bottom right in Arabic, full width on a phone) a couple of seconds in — after the starting-gate screen has finished. It says that the site saves only what it needs to work and to remember your choices, and that there are no analytics, advertising or tracking cookies. It links to the [Cookies Policy](./legal-pages.md), which lists exactly what is saved, and has one button: **OK**.

It isn't a pop-up that blocks the page: visitors can keep reading and clicking, and it stays through page changes until they close it.

## Why there is nothing to accept

The site runs no analytics, advertising or tracking, so there is nothing to choose. An "Accept all" button, or an analytics switch, would ask permission for something that does not exist.

## It remembers

**OK** (or the Escape key while the card has the keyboard focus) saves `closed` under `alr-cookie-consent` in the visitor's own browser (`localStorage`), so the notice doesn't return. People who answered the older banner are not shown it again. The footer's **"Cookie notice"** button (next to Terms, Privacy and Cookies) shows it again. Escape pressed elsewhere on the page never closes it.

## If something optional is ever added

Before anything optional runs (analytics, say), the notice has to become a real choice again:

- say what it is, and let people refuse as easily as they accept;
- keep it off until they say yes, and ask people who closed the notice too — a saved `closed`, or a "yes" from the old banner, is not consent;
- let them change their mind from the footer;
- update the Cookies Policy, the Privacy Policy and their dates.

## Accessibility

It is a labelled, non-modal dialog; **OK** is at least 44 px tall and wide; it works with the keyboard only, and in Arabic it mirrors right to left.

## Tests

`tests/e2e/cookie-banner.spec.ts` and `cookie-banner.mobile.spec.ts` — see [testing.md](./testing.md). The test setup (`playwright.config.ts`) starts every other test as a visitor who has already closed the notice, so it never covers anything there.
