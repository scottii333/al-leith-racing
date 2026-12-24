# Legal pages: Terms, Privacy and Cookies

[← back to the guide](./README.md)

**Addresses:** `/en/terms`, `/en/privacy`, `/en/cookies` (and `/ar/…`)
**Files:** `src/components/legal/LegalDocument.tsx` (the layout every legal page shares), `src/components/legal/LegalContents.tsx` (the side list that follows the reader), `src/components/legal/LegalPage.tsx` (builds a page from the words and adds the search-engine data), one small page file each in `src/app/[locale]/terms|privacy|cookies/`, the words in the translation files under `legalDocs`

## What they are

Three complete documents, linked from the footer's "Legal" column. They are written from what the site **really does** — nothing is borrowed from another site:

- **Terms & Conditions** (14 sections: the website and, since 20 December 2026, the phone app, whose four sections are the members' area, the community rules and what you post, removing content and access, and notifications; the rules are the six in the app, `communityRules` in the app's words) — who runs the site, how it may be used, that results are taken from official public results and nothing is betting, financial or investment advice, who owns the photographs and text, how enquiries work, links to other sites, availability, responsibility, changes, law and complaints.
- **Privacy Policy** (17 sections: the website and, since 20 December 2026, the phone app) — what the contact form collects (full name, email, mobile number with its country, whether it is on WhatsApp, the concern, the message) and what the account deletion form collects (full name, the account's email, an optional note), what the host records automatically, what is kept on the visitor's device, that there is no analytics or advertising tracker, why the information may be used, who handles it (the team by email through Resend, and the hosting provider), where it is processed, how long it is kept, security, then four sections about the app (what we keep about a member, what the app uses on the phone, where it is kept and for how long, and deleting an account, which links to the ["Delete your account" page](./delete-account-page.md)), the visitor's rights and how to use them, children, other services, changes. The app facts come from `mobile/docs/privacy-facts.md`: change that page and this one together.
- **Cookies Policy** (7 sections) — what cookies and similar storage are, a table of everything the site saves (on a phone each entry is shown as a stacked block — name and type, then what it is for and how long it lasts — so nothing runs off the screen), optional cookies (none today), how to change the choice (the footer's "Cookie settings"), third parties, changes, contact.

Each page has a title, the date it was last changed ("Last updated 24 December 2026"; each page has its own, `updated` and `modified` in its own words), an introduction, a list of its sections on the side (which stays in view on wide screens, jumps to each section when you select it, and **highlights the section you are reading** as you scroll — in old-money red text on a soft red background on the light page, and in old-money white text on a soft white background on the dark page; the last section is highlighted at the very end of the page), the numbered sections and the usual "Talk to the stable" block. In Arabic everything is written in Arabic and mirrored right to left.

## The cookie table is checked against the site

The table lists four things: `NEXT_LOCALE` (a cookie that remembers the language when it differs from the browser's), `theme` (light or dark), `alr-cookie-consent` (the answer to the cookie banner) and `alr-gate-shown` (the opening animation has played this visit). A test visits the site, changes the language and the theme, and checks that these are the only things saved. **If anything new is ever saved on the visitor's device, add it to the table (`legalDocs.cookies.table` in both languages) and to that test**, and give optional ones a switch in the cookie banner ([cookie-banner.md](./cookie-banner.md)).

## Keep in mind

- These are written to be accurate and complete for the site as it is, in plain language. They name no company registration, address or court, because none has been supplied; the law clause is general. **Have them reviewed by a lawyer** before launch, and add the owner's legal details if the lawyer asks for them.
- If anything changes — a new analytics tool, a new way to collect data, a new service that receives messages — update the Privacy and Cookies policies **and the date** (the page's own `updated` and `modified` words, in both languages).

## For search engines

They are real pages: listed in the sitemap, with their own title and description, and described as web pages with the date they were changed. See [seo-and-metadata.md](./seo-and-metadata.md).

## Tests

`tests/e2e/legal-pages.spec.ts` — see [testing.md](./testing.md).
