# Legal pages: Terms, Privacy and Cookies

[← back to the guide](./README.md)

**Addresses:** `/en/terms`, `/en/privacy`, `/en/cookies` (and `/ar/…`)
**Files:** `src/components/legal/LegalDocument.tsx` (the layout every legal page shares), `src/components/legal/LegalContents.tsx` (the side list that follows the reader), `src/components/legal/LegalPage.tsx` (builds a page from the words and adds the search-engine data), one small page file each in `src/app/[locale]/terms|privacy|cookies/`, the words in the translation files under `legalDocs`

## What they are

Three complete documents, linked from the footer's "Legal" column. They are written from what the site **really does** — nothing is borrowed from another site:

- **Terms & Conditions** (15 sections: the website and, since 20 December 2026, the phone app, whose five sections are the members' area, the community rules, what members post, removing content and access, and notifications; the app shows a short form of the rules and these Terms carry the full list) — who runs the site and the app and publishes them, how they may be used, that public results are taken from official public results and nothing is betting, financial or investment advice, who owns the photographs and text, how enquiries work, links to other sites, availability, responsibility, changes, law and complaints.
- **Privacy Policy** (20 sections: the website and, since 20 December 2026, the phone app) — names the company that publishes both (MIDLINE INVESTMENT L.L.C, Business Bay, Dubai). For the website: what the contact form and the account deletion form collect, what the host records, what is kept on the visitor's device, that there is no analytics or advertising tracker, why it may be used, every company that receives it (Amazon Web Services, Apple, Expo, OpenAI, Resend, Namecheap, Vercel, Google), where it is processed, how long it is kept, and security. For the app: use without an account, what is kept about members, who sees what, the people shown on the public pages, what the app uses on the phone (including what the update check sends Expo; speed and crash numbers are switched off), how long each thing is kept, and deleting an account, which links to the ["Delete your account" page](./delete-account-page.md). Then the visitor's rights and how to use them, children, other services and changes. The app facts come from `mobile/docs/privacy-facts.md`: change that page and this one together.
- **Cookies Policy** (7 sections) — what cookies and similar storage are, a table of everything the site saves (on a phone each entry is shown as a stacked block — name and type, then what it is for and how long it lasts — so nothing runs off the screen), optional cookies (none today), that there is nothing to accept and how to see the notice again (the footer's "Cookie notice"), third parties, changes, contact.

Each page has a title, the date it was last changed ("Last updated 26 December 2026"; each page has its own, `updated` and `modified` in its own words), an introduction, a list of its sections on the side (which stays in view on wide screens, jumps to each section when you select it, and **highlights the section you are reading** as you scroll — in old-money red text on a soft red background on the light page, and in old-money white text on a soft white background on the dark page; the last section is highlighted at the very end of the page), the numbered sections and the usual "Talk to the stable" block. In Arabic everything is written in Arabic and mirrored right to left.

## The cookie table is checked against the site

The table lists four things: `NEXT_LOCALE` (a cookie that remembers the language when it differs from the browser's), `theme` (light or dark), `alr-cookie-consent` (that the cookie notice was closed) and `alr-gate-shown` (the opening animation has played this visit). A test visits the site, changes the language and the theme, and checks that these are the only things saved. The app's introduction page at app.al-leithracing.com has no notice and saves only `alr-app-theme` and `alr-gate-shown`; "Your choices" says so, and a second test checks it. **If anything new is ever saved on the visitor's device, add it to the table (`legalDocs.cookies.table` in both languages) and to that test**; an optional one also needs a real choice in the cookie notice before it runs ([cookie-banner.md](./cookie-banner.md)).

## Keep in mind

- These are written to be accurate and complete for the site as it is, in plain language. They name the publishing company and, in the Terms, the law and courts (United Arab Emirates, Dubai); no page names a company registration number. The owner decided on 26 December 2026 that no lawyer is asked: Claude checks both languages against what the app and our server really do ([go-live.md](../../mobile/docs/go-live.md), step 2). That check is not legal advice.
- Some sentences are only true while the code and the accounts behind them are: the automatic deletion needs production deployed with `cleanUpDeletes: true` (`infra/lib/config/environments.ts`, what it deletes is in `backend/src/cleanup/`), and the Expo sentence needs an app built with EAS Observe switched off (`mobile/app.json`). "No longer than 14 days" for database backups also needs the weekly check of hand-made copies ([runbook](../../backend/docs/runbook.md)). Change the words when any of them changes.
- "Who we share it with" confirms that every company gives the same or equal protection (Apple's App Review Guidelines, 5.1.1(i)): read a company's terms and privacy notice before adding it, and again when they change.
- If anything changes — a new analytics tool, a new way to collect data, a new service that receives messages — update the Privacy and Cookies policies **and the date** (the page's own `updated` and `modified` words, in both languages).

## For search engines

They are real pages: listed in the sitemap, with their own title and description, and described as web pages with the date they were changed. See [seo-and-metadata.md](./seo-and-metadata.md).

## Tests

`tests/e2e/legal-pages.spec.ts` — see [testing.md](./testing.md).
