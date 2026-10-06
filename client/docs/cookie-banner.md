# The cookie banner

[← back to the guide](./README.md)

**Files:** `src/components/layout/CookieBanner.tsx` (the banner), `src/components/layout/CookieSettingsButton.tsx` (the footer's "Cookie settings"), `src/lib/cookie-consent.ts` (remembers the choice), words in the translation files under `cookieBanner`

## What it does

The first time someone visits, a small old-money-styled card appears in the bottom corner (bottom left in English, bottom right in Arabic, full width on a phone) a couple of seconds in — after the starting-gate screen has finished — and asks about cookies:

- **Accept all** — allows optional cookies.
- **Essential only** — keeps optional cookies off.
- **Customize** — shows what's in each group: *Essential* (always on — what the site needs to work, such as remembering your light or dark choice) and *Analytics* (optional, off unless allowed), with a switch, then **Save my choices** or **Accept all**.

It isn't a pop-up that blocks the page: visitors can keep reading and clicking, and it stays through page changes until answered. The first question can't be skipped with the Escape key.

## It remembers, and can be changed

The answer is saved in the visitor's own browser (`localStorage`, under `alr-cookie-consent`), so the banner doesn't return. The footer has a **"Cookie settings"** button (next to Terms, Privacy and Cookies) that reopens it on the Customize view with the current choice; Escape or "Close" leaves it unchanged.

## What it controls today

**Nothing optional is running on the site yet** — there is no analytics or tracking. The banner and the saved choice are in place so that anything optional added later must first ask `hasConsent("analytics")` (in `src/lib/cookie-consent.ts`) and stay off unless the visitor said yes. The wording says exactly this, and the "Cookie policy" link goes to the Cookies page, which still needs its real text (until then it shows the coming-soon message).

## Accessibility

It is a labelled, non-modal dialog; the switch is a real switch ("Analytics, on/off"); every button is at least 44 px tall; it works with the keyboard only, and in Arabic it mirrors right to left.

## Tests

`tests/e2e/cookie-banner.spec.ts` and `cookie-banner.mobile.spec.ts` — see [testing.md](./testing.md). The test setup (`playwright.config.ts`) starts every other test as a visitor who has already answered, so the banner never covers anything there.
