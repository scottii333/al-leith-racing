# Achievements list (saved data)

[← back to the guide](./README.md)

**File:** `src/lib/achievements.ts` (the facts) and `messages/en.json` / `messages/ar.json` under `achievements` (the words)

## What it is

The complete list of Al Leith Racing's wins that could be confirmed in public race records — official results, the Emirates Racing Authority, France Galop, Racing Post and press releases — oldest first. Each win has a link to where it was checked.

The homepage's "Featured Wins" only shows the three newest wins in the UAE, newest first (the file itself stays oldest first — the homepage flips the order). The rest are kept for the Achievements page, which isn't built yet.

## How it decides what's "featured"

Featured Wins is chosen by a rule, not by hand (owner's choice, 14 December 2026): **the three newest wins in the UAE**, newest first (`featuredWins` in `src/lib/achievements.ts`). A new UAE win features itself and pushes the oldest of the three off. Wins abroad, the Group wins included, are only on the Achievements page. To change how many wins show, change `FEATURED_COUNT` in the same file. (From 30 November to 14 December 2026 the rule was every Group race win plus the three newest wins.)

## What's in it now (December 2026)

Only wins where **Al Leith Racing (or Al Leith Racing Club) was the owner on the day** are listed — checked on each race's official result. That gives **22 wins: 12 in the UAE, 5 in the UK, 4 in France and 1 in Morocco**, which is the number in the lead of the Achievements, Calendar and News pages. (The About page's "Wins" number is different: it is the owner's own count, kept in `src/lib/stable-stats.ts`.)

## Prize money (14 December 2026)

On 14 December 2026 the owner asked to show each UAE win's prize to the winner, from Emirates Racing. This replaces the 30 November 2026 request to leave prize money out of the result notes. Each UAE win's facts now end with **Prize** ("AED 99,000 to the winner"): the 1st share in the race's official "Prize Breakdown" on Emirates Racing. Wins in the UK, France and Morocco have no prize yet, because Emirates Racing does not cover them.

| Win | Race total | To the winner | How it was checked |
|---|---|---|---|
| Rakaan, Jebel Ali, 15 Nov 2025 | AED 72,000 | AED 43,200 | Race result |
| Al Laith, Abu Dhabi, 6 Dec 2025 | AED 500,000 | AED 300,000 | Race result (the AED 500,000 shown before was the race total) |
| Al Laith, Al Ain, 3 Jan 2026 | — | not shown | The race result page answers "page not found" (checked 14 Dec 2026) |
| Miss Yechance, Meydan, 9 Jan 2026 | AED 190,000 | AED 114,000 | Race result |
| Antrim, Meydan, 16 Jan 2026 | AED 190,000 | AED 114,000 | Race result |
| Vercors, Meydan, 6 Mar 2026 | AED 175,000 | AED 105,000 | Race result |
| Al Leith Thunder, Jebel Ali, 15 Mar 2026 | AED 72,000 | AED 43,200 | Race result |
| Majd Al Leith, Meydan, 20 Nov 2026 | AED 165,000 | AED 99,000 | Race result |
| Mossoul, Abu Dhabi, 26 Nov 2026 | AED 66,000 | AED 39,600 | The race result page answers "page not found". His horse page shows AED 46,860 in all; AED 7,260 of that is his 3rd place on 29 October 2026 (that race's result), which leaves AED 39,600, the 1st share of an AED 66,000 race |
| Al Leith Warrior, Jebel Ali, 28 Nov 2026 | AED 72,000 | AED 43,200 | The race result page answers "page not found". His horse page shows AED 43,200 in all, from one run and one win |
| Al Leith Shadow, Meydan, 4 Dec 2026 | AED 165,000 | AED 99,000 | Race result |
| Al Laith, Abu Dhabi, 12 Dec 2026 | AED 500,000 | AED 300,000 | Race result |

**The UAE totals in the Achievements summary and the About page** (`OWNER_RESULTS.uae` in `src/lib/stable-stats.ts`) are the Emirates Racing Authority's, to 12 December 2026: **16 wins from 82 runs, 19 more placings, AED 2,280,470.** Emirates Racing shows the stable's career (16 wins from 82 runs) and the 2026/27 season (5 wins from 29 runs, 3 seconds, 2 thirds, 3 fourths, AED 725,960). Taking the season away leaves 11 wins from 53 runs, exactly the owner's October 2026 figure, so that figure is the 2025/26 season. The total adds the two: AED 1,554,510 + AED 725,960 = AED 2,280,470, and 11 + 8 = 19 placings. France and the UK stay the owner's own figures (8 and 5 wins, 28 placings).

| Date | Horse | Win | Country | Featured? |
|---|---|---|---|---|
| 16 Jul 2025 | Miss Yechance | EBF Restricted Novice Stakes, Catterick — her first win for Al Leith | UK | No |
| 15 Nov 2025 | Rakaan | 2yo Maiden Stakes (Daaeem incentive race), Jebel Ali | UAE | No |
| 5 Dec 2025 | Antrim | All-weather handicap, Newcastle | UK | No |
| 6 Dec 2025 | Al Laith | UAE Breeders' Cup for Arabian Purebreds, Abu Dhabi (AED 500,000) | UAE | No |
| 3 Jan 2026 | Al Laith | Conditions race, Al Ain | UAE | No |
| 9 Jan 2026 | Miss Yechance | DP World Express Handicap, Meydan | UAE | No |
| 16 Jan 2026 | Antrim | Azizi Milan Handicap, Meydan | UAE | No |
| 6 Mar 2026 | Vercors | Emaar Velocity Handicap, Meydan | UAE | No |
| 15 Mar 2026 | Al Leith Thunder | ESS Maiden Cup, Jebel Ali | UAE | No |
| 19 Aug 2026 | Miss Yechance | Irish Thoroughbred Marketing Handicap, York | UK | No |
| 19 Sep 2026 | Buraak | Group 3 UAE President Cup for Purebred Arabians, Casablanca-Anfa (14th leg of the 33rd edition) | Morocco | No |
| 19 Sep 2026 | Miss Yechance | Group 3 World Trophy, Newbury | UK | No |
| 20 Sep 2026 | Laith | Prix Alsace Lait (Prix du Rhin), conditions race, Strasbourg | France | No |
| 4 Oct 2026 | Miss Yechance | Group 1 Prix de l'Abbaye, ParisLongchamp (also earned a Breeders' Cup Turf Sprint place) | France | No |
| 1 Nov 2026 | Spareo | Group 3 Prix Mushrae (3-year-old Purebred Arabian colts and geldings), Toulouse | France | No |
| 5 Nov 2026 | Karama Al Leith | Prix du Clos Guiot, maiden race for 3-year-olds, Marseille (Pont de Vivaux) — her first win | France | No |
| 20 Nov 2026 | Majd Al Leith | Azizi Riviera, maiden race for 2-year-olds, Meydan — won on his first start | UAE | No |
| 26 Nov 2026 | Mossoul | Al Asayl Maiden, Abu Dhabi — his first win, at his second start | UAE | No |
| 27 Nov 2026 | Ezz Al Leith | EBF Novice Stakes for 2-year-olds, Southwell — won on his first start | UK | No |
| 28 Nov 2026 | Al Leith Warrior | The Ghaf Tree Stakes, maiden race, Jebel Ali — won on his first start | UAE | Yes |
| 4 Dec 2026 | Al Leith Shadow | ARN, Race 1, maiden race for 2-year-olds, Meydan | UAE | Yes |
| 12 Dec 2026 | Al Laith | UAE Breeders' Cup for Arabian Purebreds, Race 3, Abu Dhabi — his second win in a row in this race | UAE | Yes |

Morocco is not one of the stable's own countries (its horses are trained in the UAE, the UK and France); Buraak's win counts as a win in Morocco, with Morocco's flag on its card, but Morocco has no section on the About or Team pages, and his trainer Ali Mohamed is not on the team. Buraak's win is confirmed by the Moroccan and UAE press (le360, Sharjah24, Yabiladi: Al Leith Racing's colours, trainer Ali Mohamed, jockey Mohcine Lafram, 1,900m on sand, 2:12.63, by 1¾ lengths) and the stable's own post. Laith's win is confirmed by the official result (Equidia, Geny: Strasbourg, 1,400m, good-soft, by 3 lengths in 1:26.2, A. Lemaitre for J. Reynier); those pages don't show the owner, but Laith is on the owner's list with Jérôme Reynier and the stable's own post names Al Leith Racing as owner.

Al Laith's 3 January 2026 win falls between two dates when he is on record as Al Leith's (6 December 2025 and today), so it counts. The site no longer quotes Al Laith's whole-career totals (12 wins from 25 starts, AED 1,637,400): they were larger than the stable's own UAE figures and mixed his career with the stable's count.

Spareo's win is confirmed by the official result on Geny, ZEturf and Equidia (Toulouse, 1 November 2026, 1,600m on good-soft turf, 5 runners, €25,000, 1:43.80, by ¾ of a length from Nadau de Faust, X. Thomas-Demeaulte for G. Guedj-Gay). Both Geny and ZEturf list the Prix Mushrae as **Groupe III**, and the banner in the owner's presentation photo reads "Groupe III – PA". One of the stable's English captions says "Gr.2" — that is wrong and was not used. The result pages do not show owners; Al Leith Racing as owner comes from the stable's own post (and the French Arabian racing association's caption), the same way Laith's Strasbourg win was counted. Trainer Xavier Thomas-Demeaulte is on the Team page, so the card names him.

Karama Al Leith's win is confirmed by the official result on Geny and Equidia (Marseille-Pont de Vivaux, 5 November 2026, race 8, a maiden conditions race for 3-year-olds that had never won, 1,500m on the all-weather track (PSF, standard), 8 runners, €15,600, 1:30.5, by a neck from Kanewko, A. Orani for J. Reynier). Equidia's race report says it was her first win at her tenth start. The result pages don't show owners; the owner's screenshot of the France Galop result names **Al Leith Racing** as owner (with her breeding: by Hard Spun out of Gisele's Angel, bred by Skyfall Thoroughbreds LLC, prize €7,800). She is on the owner's list with Jérôme Reynier, who is on the Team page. Its photo has a focus point at 60% so she stays in the tall Featured Wins frame. Equidia's two comments disagree on whether she led all the way, so the site doesn't say.

Majd Al Leith's win (Meydan, 20 November 2026) comes from the owner's own post with two photos of the race, and the Dubai Racing Club's official race card for that night: Race 4, the Azizi Riviera at 7:15 PM, a maiden for 2-year-olds over 1,400m (AED 165,000 in total, AED 99,000 to the winner). The card lists him as number 10, a 2-year-old bay colt by Mo Donegal out of Bennett Jean, bred by Caliburn Farm, owned by **Al Leith Racing**, trained by Antonio Cintra and Julio Olascoaga and ridden by Daniel Tudhope, with no earlier starts, so it was his first race. The photos show number 10 winning on the dirt. The owner's post spells the jockey "Thudhhope"; the race card and his silks say Tudhope, which is used. The official result (margin, time, odds) was not yet published on 21 November 2026, so those facts are left out until it is. Its photo has a focus point at 90% so the horse's head stays in the tall Featured Wins frame. Al Leith Spirit, the stable's other runner in the race (trained by Doug Watson), is not part of this win.

## How each win is written

Mossoul's win (Abu Dhabi Turf Club, 26 November 2026) and Al Leith Warrior's win (Jebel Ali, 28 November 2026) are confirmed by Emirates Racing: the owner page for **Al Leith Racing** lists both as 1st, and each horse's page gives the facts. Mossoul: race 5, the Al Asayl Maiden, 2,200m on turf, 1st of 14 by 3.29 lengths in 2:31.59, ridden by Daniel Tudhope, his first win at his second start. Al Leith Warrior: race 3, The Ghaf Tree Stakes, a maiden over 1,200m on dirt, 1st of 5 by 0.74 lengths in 1:12.75, AED 43,200 to the winner, trained by Antonio Cintra and Julio Olascoaga and ridden by Daniel Tudhope, on his first start. The prize money was left out of the result notes of these wins at the owner's request (30 November 2026), until the owner asked for it on 14 December 2026 (see "Prize money" above). Mossoul's trainer is Tahnon Helal Alalawi: Emirates Racing spells him "Tahnon Alalawi", and the owner gave the full name (30 November 2026), which replaced the older "Tahnon Alaoui" in the Team section.

Al Leith Shadow's win (Meydan, 4 December 2026) comes from the owner's own post (published that evening, with five photos of the race) and the owner's screenshot of the Dubai Racing Club result: Race 1 at 5:30 PM, the ARN, a maiden for Northern Hemisphere 2-year-olds over 1,200m on dirt (AED 165,000 in total), won by **Al Leith Shadow (USA)**, a 2-year-old dark bay or brown colt, number 1, in 1:12.90 from draw 6 at a starting price of 3.50, trained by Antonio Cintra and Julio Olascoaga and ridden by Daniel Tudhope. The race card names the race only "ARN" (its sponsor), so the site does too. The owner confirmed the date (5 December 2026). The Emirates Racing site did not answer when it was checked on 5 December 2026, so the field size, the winning margin and whether it was his first start are left out until they can be confirmed. He is on Antonio Cintra and Julio Olascoaga's horse list (`src/lib/horses.ts`).

Al Laith's second UAE Breeders' Cup (Abu Dhabi Turf Club, 12 December 2026, UAE President's Cup day) is confirmed by Emirates Racing: the official result of Race 3 and the owner page for **Al Leith Racing**, which lists it as 1st. Race 3, the UAE Breeders' Cup, a conditions race for Purebred Arabians aged 4 and over bred in the UAE, 1,600m on good turf, 1st of 16 by 2.57 lengths from Af Man'oot in 1:43.27, number 4, trained by Ahmed Al Mehairbi and ridden by Connor Beasley. He won the same race on 6 December 2025. The site keeps the 2025 race name, "UAE Breeders' Cup for Arabian Purebreds", for both wins; the Achievements page's race-name marquee shows each name once, so it has 21 names for the 22 wins. The prize to the winner, AED 300,000 of the AED 500,000 race, is in its facts since 14 December 2026 (see "Prize money" above). The photo is the owner's, shared on 14 December 2026.

Ezz Al Leith's win (Southwell, 27 November 2026) is confirmed by the official result on Sporting Life and Racing Post: the 5:15 PM AWC Finals Day At Newcastle 26th March EBF Novice Stakes (GBB Race), Class 3, for 2-year-olds, 7 furlongs 14 yards on the all-weather (standard), 9 runners, won by 2¼ lengths at 11/10 favourite in 1:30.10, £7,020 to the winner, trained by Karl Burke and ridden by Clifford Lee ("C Lee" on the result). Racing Post lists the owner as **Al Leith Racing**. The race card and a public post about the race say it was his first start. The site shortens the race name to "EBF Novice Stakes".

- **Photos:** each win names a photo (`photo`). The Prix de l'Abbaye uses the real photo from the winner's enclosure with the race banner (`miss-yechance-prix-de-labbaye-presentation.jpg`), and the Newbury World Trophy uses the owner's photo of Miss Yechance and Jack Nicholls returning to the winner's enclosure (`miss-yechance-prix-de-labbaye-return.jpg` — it was taken on Abbaye day at ParisLongchamp, so its description doesn't name a racecourse). Al Leith Thunder's Jebel Ali win uses the owner's photo of the horse and jockey Richard Mullen galloping on the dirt (`al-leith-thunder-jebel-ali.jpeg`), Al Laith's Abu Dhabi win uses the owner's photo of the horse and jockey Richard Mullen racing past the UAE President Cup banner (`al-laith-uae-president-cup.jpeg`), Miss Yechance's York win uses the owner's photo of her with Jack Nicholls in the winner's enclosure (`miss-yechance-york.jpg`), Antrim's two wins (Newcastle and Meydan) both use the owner's one photo of a chestnut horse and jockey in blue racing on dirt at night at the Dubai Racing Club (`antrim-meydan-night-race.jpeg` — see the note below), Miss Yechance's Catterick win uses the owner's photo of a chestnut horse with a white blaze in front of the field (`miss-yechance-catterick.jpg`, cropped to 3:2), Al Laith's Al Ain win uses the owner's photo of the horse and Richard Mullen winning under the lights (`al-laith-al-ain.jpg`), Miss Yechance's DP World Express Handicap win uses the owner's winner's-enclosure photo of the chestnut horse with a white blaze, her jockey in blue silks and a pink helmet, and a group of smiling people (`miss-yechance-dp-world-express.jpg`, cropped to 3:2 from the portrait original; its description names only what is visible), Vercors' Meydan win uses the owner's photo of the horse and jockey Silvestre De Sousa racing on the turf (`vercors-meydan.jpeg`), and Buraak's Casablanca-Anfa win uses the owner's photo of him winning on the sand in front of the UAE Moroccan Festival board (`buraak-casablanca-anfa.jpg`). Laith's Strasbourg win uses Al Laith's Abu Dhabi photo for now, at the owner's request (see below). On the homepage Featured Wins the photo frame is tall (4:5), so a few photos have a focus point (`ACHIEVEMENT_PHOTO_FOCUS` in the same file) that keeps the horse in view. Spareo's Toulouse win uses the owner's photo of the grey horse and jockey Guillaume Guedj-Gay, in blue, winning with a rival chasing (`spareo-toulouse.jpg`, 1488 × 1048, focus point at 25% so the horse stays in the tall frame); the owner's photo of the trophy presentation (`spareo-prix-mushrae-presentation.jpg`, the jockey in blue and two others holding up trophies in front of the Prix Mushrae board) is used **only in the News** — see "A separate News photo" below. Karama Al Leith's Marseille win uses the owner's photo of her and Antonio Orani, in blue, holding off the runner-up in orange under the lights (`karama-al-leith-marseille.jpg`); the owner's photo of her walking with a groom, number 5, on the sand at Marseille (`karama-al-leith-marseille-parade.jpg`) is used only in the News. Majd Al Leith's Meydan win uses the owner's side-on photo of him and Daniel Tudhope with the Meydan Racecourse rail behind (`majd-al-leith-meydan.jpg`, focus point at 90%); the owner's second photo, in front of the big blue timing board (`majd-al-leith-meydan-timing-board.jpg`), is used only in the News. Mossoul's Abu Dhabi win uses the owner's photo of him, number 4, and Daniel Tudhope in front of the Abu Dhabi Turf Club board (`mossoul-abu-dhabi.jpg`, focus point 45%), Ezz Al Leith's win uses the owner's photo of him and his jockey in black silks and a red cap on an all-weather track under the lights (`ezz-al-leith-southwell.jpg`, focus point 45%; its description does not name the racecourse), Al Leith Warrior's Jebel Ali win uses the owner's photo of him, number 1, and Daniel Tudhope on the dirt (`al-leith-warrior-jebel-ali.jpg`, focus point 40%), Al Leith Shadow's Meydan win uses the owner's photo of him, number 1, and Daniel Tudhope in front of the Longines clock and the big blue timing board (`al-leith-shadow-meydan.jpg`, focus point 68% so his head stays in the tall frame), and Al Laith's 2026 Abu Dhabi win uses the owner's photo of him in a red hood and Connor Beasley walking back after the race with a groom in the number 4 bib (`al-laith-uae-breeders-cup-2026.jpg`, cropped to 3:2 from the portrait original, focus point 53%). The photo files are listed in `src/lib/achievement-photos.ts`.
- **A separate News photo:** a win can name a different photo for the News with `newsPhoto` (the homepage news story, the News page lead, its index and its structured data). The win card, Achievements page and Calendar keep `photo`. Spareo's, Karama Al Leith's and Majd Al Leith's wins use it; without `newsPhoto`, the News shows the same photo as the win card.
- **In the data file:** a short name (`key`), the horse, the date, the country, the Group level when it was a Group race (`grade`, used to count Group 1 wins in the About section), the trainers (using the Team section's short names, when they're on the team), which stand-in photo to use, and the source links. When only the month is known (the York win), the date is just year and month.
- **In the translation files:** the category ("Group 1 · France"), the race, the venue and a one-line note, in English and Arabic. The photo descriptions are listed once per photo under `achievements.photos`.

## Check these photos

Three photos were placed on a win card at the owner's request, but what they show doesn't obviously match the card, so their descriptions name **only what is visible**, not the racecourse or jockey. Please confirm them:

- **Antrim (Newcastle, 5 Dec 2025, and Meydan, 16 Jan 2026):** both cards use the owner's one Antrim photo (`antrim-meydan-night-race.jpeg`, a night race on dirt, Dubai Racing Club rail visible), supplied by the owner. Its description names only what is visible. Please confirm it is Antrim and which race it shows.
- **Miss Yechance, DP World Express (Meydan, 9 Jan 2026, at night):** the photo is the winner's enclosure after the race, at night, with a DP World number 15 bib — it matches the race.
- **Miss Yechance, Catterick (16 Jul 2025):** the photo looks like the same daytime race as the one above (the saddle cloths read "Dubai Duty Free").
- **Laith, Strasbourg (20 Sep 2026):** for now it shows `al-laith-uae-president-cup.jpeg`, which is a different horse (Al Laith) at Abu Dhabi; its description says exactly that. Replace it when the owner's Strasbourg photo arrives.

## Left out on purpose

- **Breeders' Cup Turf Sprint "win"** — winning the Abbaye earned the place; it's part of that win, not a separate one.
- **Better And Better at Haydock (10 August 2025)** — a confirmed win, **taken off the site at the owner's request** because there is no photo of it yet. To bring it back, restore its entry in `src/lib/achievements.ts`, its description under `achievements.items.betterAndBetter` in both translation files, and Haydock in the "Where we compete" strip (`marquee.items` and `src/lib/racecourses.ts`) — all in the git history.
- **Wins before Al Leith owned the horse:** Miss Yechance at Redcar (26 May 2025, owned by D Lovatt & C Bacon), Better And Better at Hamilton (11 June 2025, Keatley Racing Owners Group), Antrim at Newcastle (14 October 2025, Juddmonte), Jouncy at Goodwood (July 2024).
- **Al Laith's earlier wins (December 2023 – October 2025)** — including two Group 2s — because the result for his Group 2 at Meydan on 8 March 2024 lists a different owner (Al Rahmani Racing), so they can't be counted as Al Leith's without each owner being checked.
- **Laith (Jérôme Reynier)** at ParisLongchamp on 4 October 2026 — third, not first, in a handicap (his Strasbourg win on 20 September is listed).
- **Buraak's 2025 UAE President Cup at Casablanca-Anfa (27 April 2025)** — he was owned and trained by Daissaoui Mohamed then, not Al Leith.
- **Honest Desert** (Meydan, 6 March 2026) — owned by Maktoum Sultan Al Subousi, not Al Leith.

## Things to confirm with the owner

- **Spareo's photo** carries the photographer's signature in the bottom corner. Please confirm the site may use it, and whether a credit line is wanted.
- **Left off the site on purpose** (the captions say them, but no public record we found confirms them): that this was Spareo's third win, that he cost €335,000 at the June online sale, that he is the first AKTEM graduate to win a Group race, and that his trainer and jockey won all three Group races on the Toulouse card.
- Al Leith Thunder's trainer: official results list **Musabbeh Al Mheiri**, so that's what the win says — but the Team section treats him and Ahmed Al Mehairbi as the same person, so his name isn't linked to a Team card.
- The Emirates Racing Authority's owner tables show Al Leith Racing with **10 wins from 45 runners** (AED 1,453,750) in one UAE season, but the season couldn't be confirmed (search copies disagree between 2024/25 and 2025/26). If it is 2025/26, there are four more UAE wins to find and add. Its current-season listing shows 6 wins from 16 runs, also for a period that couldn't be confirmed.

**To add a win:** add it to `src/lib/achievements.ts` in date order, then add its words under `achievements.items` in both translation files. A check in the test suite (`tests/e2e/achievements-data.spec.ts`) fails if a win is missing its English or Arabic words, is out of date order, or has no source.

- **Rakaan (Jebel Ali, 15 Nov 2025):** checked against the Racing Post result and the Emirates Racing Authority racecard — won by a head at 12/1 over 1,200m on dirt (8 runners), trained by Julio Olascoaga, ridden by Daniel Tudhope, owned by Al Leith Racing Club. The owner wrote the name "Rakkan"; the official records spell it "Rakaan", which the site uses. The owner's photo (`rakaan-jebel-ali.jpeg`) shows Tudhope in blue winning with Adrie de Vries (who rode the runner-up) in red close behind.
