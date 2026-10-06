# Team page

[← back to the guide](./README.md)

**Address:** `/en/team` and `/ar/team`
**Files:** `src/app/[locale]/team/page.tsx`, `src/components/team/TeamStables.tsx`, `src/lib/team.ts` (who is on the team, in what order, and their portraits), words in the translation files under `teamPage` (page text) and `team.members` (each person's name, role, note and photo description)

## What it is

The team, country by country (UAE, United Kingdom, France). Under each country, every stable gets one row:

- **Left — the trainer:** portrait, full name, role (for example "Trainer · UAE") and a one-line note. A stable run by two people (Antonio Cintra and Julio Olascoaga) shows both, one under the other. Someone without a photo yet (Ahmed Al Mehairbi) shows their initials and "Photo coming soon".
- **Right — the horses:** the number of horses, then every horse that stable trains for Al Leith Racing, with the country letters the owner wrote next to it (for example IRE, USA). On wider screens the list runs in two columns.

The horses come from the owner's list ([horses-data.md](./horses-data.md)); the notes and roles are the same ones the homepage team row uses.

Each person has their own spot on the page (`/en/team#watson`, `/en/team#cintra`, …). Clicking a name in the homepage's team row opens the Team page at that person.

## For search engines and AI answers

The page has its own title and description and lists every person in structured data with their name, role, note and photo, as working for Al Leith Racing, plus a breadcrumb trail (Home → Team).

## Tests

`tests/e2e/team-page.spec.ts` checks the single main heading, the three countries in order, that each trainer shows their role and note above their horses (Karl Burke's four, the shared Cintra & Olascoaga list of 15), all 55 horses and 14 portraits, that a link to a person lands on them, the structured data, and the Arabic version. `tests/e2e/inner-pages.mobile.spec.ts` checks it fits a phone screen.
