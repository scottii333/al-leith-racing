# Team page

[← back to the guide](./README.md)

**Address:** `/en/team` and `/ar/team`
**Files:** `src/app/[locale]/team/page.tsx` (title, marquee), `src/components/team/TeamStage.tsx` (the pinned navigation and portrait, and the list of stables), `src/lib/team.ts` (who is on the team, in what order, and their portraits), words in the translation files under `teamPage` (page text) and `team.members` (each person's name, role, note and photo description)

## What it is

The team, laid out like a racing magazine's "stage": one clear focus at a time, easy to move around. It follows the site's light and dark themes.

1. **Introduction** — a very large title and one sentence: how many people and stables, and in which countries (the per-stable horse lists are hidden for now).
2. **A marquee** of every horse's name, each with a small burgundy chess-knight (the site's sign for a horse) in front, gliding sideways between thin lines (it stands still with "reduce motion" on).
3. **The stage** — two columns on a computer:
   - **Left, pinned while you scroll, in a card of the same style:** the country navigation (compact rows) (UAE, United Kingdom, France, each with its number of stables and horses — the country you're reading is marked with a red line; click one to jump to it), and under it a square portrait of the stable you're reading, about 340 px wide — big enough to see clearly, small enough that the photos stay sharp. It fades to the next stable as you scroll, with the name and a counter ("02 of 13") under it.
   - **Right:** every stable as a card in the same style as the Achievements page's win cards — **a soft old-money white surface with a thin burgundy border and a finer line just inside it**, which stays light in both light and dark mode. The cards sit under a band for each country with its flag and numbers (navy in light mode, old-money white in dark mode). Each card's top line shows the flag and role (for example "Trainer · UAE") with the card's number ("No. 02") on the other side, then the trainer's name in large type and the one-line note, then — **the table of the stable's horses (No., Horse) is hidden for now**: it is commented out in `TeamStage.tsx`, so remove the comment wrapper to bring it back. (The country letters the owner wrote next to each name, such as IRE or USA, are still saved in `src/lib/horses.ts` but are no longer shown anywhere.) Like the homepage's Featured Wins, a card stays hidden until it is well into the screen, then rises and fades in, its frame settling from slightly smaller and its text a beat later. The card in the middle of the screen gets a solid burgundy border. A thin line and the stable's horse count close each card. When the table is shown, hovering a horse row turns it old-money white with navy text (a soft burgundy tint in dark mode).
4. **Talk to the stable** — the closing block every inner page ends with: one line and a button to the Contact page.
5. **On phones:** the country buttons stay pinned just under the menu bar as you scroll, and each person is shown in two columns — their photo on the left (about 40% of the width), and their name, role and note on the right — (the horse table, when shown, goes underneath).

A stable run by two people (Antonio Cintra and Julio Olascoaga) shows both photos side by side and both names, (the shared horse list is hidden along with the other tables). Someone without a photo yet (Ahmed Al Mehairbi and Tahnon Alaoui) shows their initials over the Al Leith crest, never a "coming soon" note.

The horses come from the owner's list ([horses-data.md](./horses-data.md)); the notes and roles are the same ones the homepage team row uses. Each person has their own spot on the page (`/en/team#watson`, `/en/team#cintra`, …); clicking a name in the homepage's team row opens the Team page at that person.

**Photo size:** the portraits are kept small on purpose — some original photos are only about 280 px wide (Doug Watson's, Julio Olascoaga's), and showing them larger makes them blurry. A larger copy of the same photo can replace the file in `public/member/` with the same name.

## For search engines and AI answers

The page has its own title and description and lists every person in structured data with their name, role, note and photo, as working for Al Leith Racing.

## Tests

`tests/e2e/team-page.spec.ts` checks the single main heading, the four countries in order (Libya first, as a band with Leith Stable's "1 stable, 50+ horses" and no trainer card yet), each trainer's role and note, the portraits, the pinned country navigation (marks the country, jumps on click), that the pinned portrait stays a moderate size and follows the stable being read, that cards fade in (and appear at once with reduced motion), the horse-name marquee, a link to a person, the closing contact block, the structured data, and the Arabic version. `tests/e2e/inner-pages.mobile.spec.ts` checks it fits a phone screen and that the country bar stays pinned on a phone.

The tests for the horse table (its rows, heading row, hover colours, the full horse count and the dark-mode hover) are marked `test.skip` while the table is hidden; un-skip them when it returns.
