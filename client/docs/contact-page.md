# The Contact page

[← back to the guide](./README.md)

**Address:** `/en/contact` (and `/ar/contact`)
**Files:** `src/app/[locale]/contact/page.tsx` (the page), `src/components/contact/` (the form and its pieces), the parts it shares with the account deletion form ([shared-pieces.md](./shared-pieces.md#forms-that-email-the-stable)), `src/lib/contact-fields.ts` (the subjects, the message limit and the error codes), `src/lib/contact-schema.ts` (the rules for each field — loaded only when the visitor presses Send, so the page itself stays light; the server checks the same rules again)

## What a visitor sees

A framed form on the left (it stays in view on wide screens while you scroll) and, on the right: a WhatsApp card and the three social profiles (Instagram, TikTok and Facebook), the enquiry email address, a short "What happens next" list (we read it → we reply within a day → we take it from there), and a framed photo inviting people to visit the stables. All input boxes have solid dark-navy borders; mistakes are shown underneath in bright red (deliberately not the burgundy brand red, so they're unmistakable). Once a valid number is typed, the form shows it back in full international format ("Check if the number is correct: +971 58 865 9313") so people can spot a typo.

The form asks for:

| Field | Notes |
|---|---|
| Full name | 2–80 characters |
| Email address | Must look like a real email |
| Mobile number | A **searchable country list** (flag + calling code; type a country name or code like "44" to find it) next to the number box. The number is checked against the chosen country, so a wrong-length UAE or UK number is refused. It's formatted as you type for countries that have a standard layout |
| WhatsApp connected? | A yes/no switch (yes by default) so the stable knows whether to reply on WhatsApp |
| Concern | What the message is about: buying or investing in a horse, training and horse care, visiting the stables, partnership or sponsorship, media and press, or something else. A link ending in `?topic=` and one of `buying`, `training`, `visit`, `partnership`, `media` or `other` opens the form with that subject already chosen (the About page's "Work with the stable" links do this); anything else is ignored |
| Message | 10–1000 characters, with a live counter ("12 / 1000") |

If something is missing or wrong, a red message appears under that field and the first problem is highlighted. After a successful send, a short burst of confetti in the brand colours (navy, olive, burgundy, sand) shoots in from both sides and the form is replaced by a thank-you note with a "Send another message" button. The page then glides smoothly all the way up to the very top of Contact Us (an instant jump with "reduce motion" on), so the visitor starts from the top and always sees the thank-you and the confetti, even after sending from the bottom of a long form on a phone. People who turn off animations on their device see the thank-you without confetti. The confetti code (`src/lib/animations/celebrate.ts`, using the small `canvas-confetti` library) only downloads at that moment, so it never slows the page down.

## Sending (emailed through Resend)

When a visitor sends the form, the browser posts it to `src/app/api/contact/route.ts`, which **checks every field again on the server** (the browser's checks are only a convenience), then emails it to the stable through [Resend](https://resend.com):

- **To:** `info@al-leithracing.com` — the stable's enquiry address. It is also shown on the page as a link, and in the page's structured data.
- **From:** `Al Leith Racing <info@al-leithracing.com>` (the same address), so the domain `al-leithracing.com` must be **verified in Resend** first.
- **Reply-to:** the visitor's own email, so pressing "Reply" answers them directly.
- **Subject and body:** the concern, name, email, mobile number (checked and written in full international form), whether they are on WhatsApp, and the message — as plain text, so nothing a visitor types can run as code.

While it sends, the button reads "Sending…" and can't be pressed twice. If sending fails (no connection, or Resend refuses), the form stays filled in and says so, pointing to the email address and WhatsApp. If the server finds a mistake the browser missed, it appears under that field.

**Spam protection:** the "I'm not a robot" box (below) when the site has a reCAPTCHA key; otherwise a hidden "bots only" box (a message that fills it is refused with the normal "couldn't send" note — never a fake success, which once made real messages vanish when a browser's autofill filled it, so the box is not on the form at all when reCAPTCHA is on), a limit of 5 messages per visitor every 10 minutes (counted in the server's memory, so it resets when the host restarts the site), a size limit, and every email header line being kept to one line.

**The email the stable receives** (`src/lib/contact-email.ts`): a clean email in the site's colours (navy, old-money white, burgundy). At the top: the sender's name, their concern and when it arrived (Dubai time). Then one-tap buttons — **Reply** (opens an email back to them), **Open WhatsApp** (only when they said their number is on WhatsApp) and **Call** — their message, and their email, mobile and WhatsApp answer. A plain-text copy goes with it for email apps that don't show designs. Anything the visitor typed is shown as plain text only, so a message can never add links or pictures of its own. To change the look or wording, edit that one file; `tests/e2e/contact-email.spec.ts` checks it.

**"I'm not a robot" box (Google reCAPTCHA v2):** shown above the Send button when the site has a reCAPTCHA key. The visitor must tick it before sending, and the server asks Google to confirm the tick before any email is sent (`src/components/shared/RecaptchaCheckbox.tsx` and `src/app/api/contact/route.ts`). Google's script loads only on this page and the ["Delete your account" page](./delete-account-page.md), never elsewhere. The Privacy and Cookies policies say so. Without a key the box is simply not shown. Its test is separate, because the box needs a key to exist: run `npm run test:e2e:captcha`.

### What you must set to make it work

These are settings of the live site (never saved in the code); `.env.example` lists them:

| Setting | What it is |
|---|---|
| `RESEND_API_KEY` | The key from your Resend account. **Without it nothing is sent** and the visitor sees the "couldn't send" message, so set it before launch. |
| `CONTACT_FROM_EMAIL` | Optional. Changes the sender (default `Al Leith Racing <info@al-leithracing.com>`). |
| `CONTACT_TO_EMAIL` | Optional. Changes where enquiries arrive (default `info@al-leithracing.com`). |
| `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` | The public site key from Google reCAPTCHA (v2 "I'm not a robot" checkbox) for `al-leithracing.com`. Needs a new deploy to take effect. |
| `RECAPTCHA_SECRET_KEY` | The matching secret key. **Never share or commit it.** Once set, every message must carry a ticked box. |
| `CONTACT_DRY_RUN` | Set to `1` to accept messages **without** sending them (used by the tests and for local work). Never set it on the live site. |

Still to do later: a confirmation email back to the visitor ("we received your message"), and a copy of each enquiry kept somewhere besides the inbox.

## Notes for later

- The country list, names and flags: the names come from the browser's built-in country names (so they appear in Arabic automatically). Flags are small image files in `public/flags/`. Phone checking uses the `libphonenumber-js` library.
- The page also tells search engines it is a Contact page (structured data) for Al Leith Racing, with the WhatsApp number, the email address and the three social profiles, plus a breadcrumb trail.
- The "Contact Us" menu link, the footer link, the search result and the homepage "Contact page" button all open this page. It's the first page listed in `src/lib/live-routes.ts`.
