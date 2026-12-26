# The "Delete your account" page

[← back to the guide](./README.md)

**Address:** `/en/delete-account` (and `/ar/delete-account`). The short address `/delete-account` works too.
**Files:** `src/app/[locale]/delete-account/page.tsx` (the page), `src/components/delete-account/DeleteAccountForm.tsx` (the request form), its words in the translation files under `deleteAccountPage`. The form's boxes, checks and sending are shared with the Contact page ([shared-pieces.md](./shared-pieces.md#forms-that-email-the-stable))

## Why it exists

Members of the phone app can delete their own account in the app. Google Play also asks for a web page where someone who no longer has the app can ask for the same thing ([Google's rule](https://support.google.com/googleplay/android-developer/answer/13327111), issue #205). This is that page: its address goes in the Google Play form. The footer's Legal list and the Privacy Policy link to it.

## What a visitor sees

1. **In the app: the quickest way** — the three steps in the app. The account is deleted at once.
2. **What is deleted**, and **What stays, and why** — with how long the copies that expire by themselves are kept.
3. **Ask us to delete it** — a form for people who cannot open the app: full name, the account's email address and an optional note. Under it is the stable's email address, for people who cannot use the form. On a wide screen it stays in view beside the text; on a phone it comes last, and a link near the top jumps to it.

Like the legal pages, it has no photographs: it is an instruction page, and nothing should come between the reader and the steps.

## What happens to a request

The form **only sends an email** to the stable (`info@al-leithracing.com`). The website does not know who has an account and deletes nothing. So:

- **The answer is always the same,** whether or not the address belongs to an account: "If this email address belongs to an account, we will write to it". Nobody can use the form to find out who is a member.
- **Anyone can type anyone's email,** so the email the stable gets starts with what to do before deleting: look the address up in the app, send a code to it, and wait for the code to come back.

When the code comes back, the system admin opens that member's page in the app, taps "Delete account" and types their own password ([decision 0117](../../mobile/docs/decisions/0117-the-admin-deletes-an-account.md)). "Remove access" is not enough: it only blocks the person and keeps their data. The steps in the email are `DELETION_STEPS` in `src/lib/contact-email.ts`: change them when the app changes.

The page promises that the account is deleted within 30 days after the person confirms, and that we write when it is done: do both.

## Protection

The same as the Contact form, because both go through `src/app/api/contact/route.ts`: every field is checked again on the server, the "I'm not a robot" box, 5 messages per visitor every 10 minutes (the two forms together), a size limit, and everything typed is shown as plain text in the email. Details: [contact-page.md](./contact-page.md).

## If the facts change

The page says what the app and our server really do. If account deletion changes in the app (`mobile/docs/decisions/0066-account-deletion.md` and `0097-how-an-account-is-deleted.md`) or a period changes (`mobile/docs/privacy-facts.md`, or `cleanUpDeletes` in `infra/lib/config/environments.ts`), change three places together: this page's words, the "Deleting your account" section of the Privacy Policy, and that facts page.

## Tests

`delete-account.spec.ts`, `delete-account.mobile.spec.ts` and `delete-account-api.spec.ts`, plus its email in `contact-email.spec.ts` and its "I'm not a robot" box in `contact-captcha.spec.ts` — see [testing.md](./testing.md).
