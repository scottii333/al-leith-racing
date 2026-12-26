# Translations (English and Arabic)

**In plain words:** how the app shows its words in the user's language.

## The rule

Every word the user sees lives in two files, and **both are always edited together**:

- `src/messages/en.json` — English
- `src/messages/ar.json` — Arabic

The one other place is `locales` in `app.json`: the Arabic of the iPhone's Face ID and photo access messages, which the phone shows and not the app ([releasing.md](./releasing.md#store-answers-already-in-appjson)).

No word is typed inside a screen or piece. The exception is the brand name "Al Leith Racing", which is the same in both languages.

## How it works

1. **The member's choice comes first.** In the members' area, Settings › Language offers "Same as my phone", English or العربية. The choice is saved on the phone (`src/lib/language-choice.ts`). A change that keeps the reading direction shows at once, with no question. A switch between English and Arabic asks first, then reloads the app once, because the phone only turns the layout right to left when the app starts; the person stays signed in and comes back to the Language screen, in the Account tab, where Back returns to Account (owners and the admin) or to Settings (a trainer) ([decision 0023](./decisions/0023-in-app-language-switch.md), [decision 0044](./decisions/0044-language-switch-keeps-session.md)).
2. With no choice (the default), the app asks the phone which language it uses (`src/i18n/index.ts`). Arabic phones get Arabic. **Every other language gets English.**
3. If a word is missing in Arabic, the English one shows instead of a blank.
4. If the user changes language in the phone's settings, the app updates (unless they chose a language in the app). Going to or from Arabic also reloads the app once by itself, so the layout turns with the words.

The words are grouped by screen: `home.…`, `signIn.…`. A screen asks for a word by name, for example `signIn.email.label`.

## Digits and dates

Numbers and dates use the digits 0-9 in English and in Arabic, and Arabic dates use the Gregorian calendar ([decision 0106](./decisions/0106-latin-digits-in-both-languages.md)). Every number or date is formatted through `src/lib/format-number.ts`, `src/lib/format-date.ts` or `src/lib/intl-locale.ts`, never with a locale typed in a screen.

Typed numbers work the same way: digits from an Arabic or Persian keyboard (٠-٩ or ۰-۹) are read as 0-9 in number, time and odds boxes. A box that takes digits only uses `onlyDigits` from `src/lib/ascii-digits.ts`, never its own filter, which would drop them (a test checks this).

## Arabic racing words

**In plain words:** one Arabic word for one thing, in the app's words and in the first content the server is filled with. Chosen in the Arabic check of 2026-12-26.

| English | Arabic | Rule |
|---|---|---|
| Trainer, jockey, owner | المدرّب، الفارس، المالك (plural الملاك) | A jockey is never راكب |
| Stable, Thoroughbred | إسطبل، مهجّن أصيل | |
| Horses, counted | حصان واحد، حصانان، 3 خيول، 11 حصانًا، 100 حصان | Never خيل for one horse |
| Racecourse | مضمار السباق | ميدان is only the Meydan course; never الحلبة |
| Win | فوز for one, الانتصارات for lists | Counted: انتصار واحد، انتصاران، 3 انتصارات، 11 انتصارًا، 100 انتصار |
| Winner's circle | دائرة الفائزين | |
| Group 1, 2, 3 | الفئة الأولى، الثانية، الثالثة | Never المجموعة |
| Level, class (field names) | المستوى، الفئة | "Class 2" inside a sentence is الدرجة الثانية, so it is not read as Group 2 |
| Maiden | خيول مبتدئة، للخيول المبتدئة | Never سباق المبتدئين |
| Handicap, conditions race | سباق تكافؤ، سباق شروط | Never هاندكاب |
| Furlong | فرلنغ | |
| Surface | الأرضية: عشبية، رملية، صناعية | Feminine. The game's turf course is مضمار عشبي |
| Going | حالة المضمار: جيدة إلى لينة، عادية | Feminine, to agree with the surface: عشبية (جيدة إلى لينة) |
| Runners | الخيول المشاركة | |
| Odds, favourite | احتمالات الفوز، المرشح الأول | |
| Finishing time, time of day | الزمن، الوقت | |

**Names**
- Al Leith Racing and Al Leith Racing Club stay in Latin letters.
- In the words we write ourselves, horse names stay in Latin letters too, and official race names keep their Latin spelling unless they have a usual Arabic one (كأس رئيس دولة الإمارات). Racecourses and people are written in Arabic.
- Text our server translates (the trainer and win forms) writes horse names in Arabic letters ([decision 0105](./decisions/0105-ai-translation-on-the-server.md)).
- When the club is the one acting, the verb is feminine (أضافت، فازت). The "added a horse" notice says أضاف, because a trainer's name can stand there too.

## A safety net

The Arabic file is checked against the English one by the code checker. If a word is added to one file and forgotten in the other, the check fails (it prints an error) instead of the app showing a blank. Run `npm run check` after any wording change.

## Right-to-left (Arabic layout)

Pieces are built so their layout flips on its own for Arabic (the "Show" word moves to the other side, spacing uses "start" and "end" instead of "left" and "right"). For the phone to actually switch the layout, the app has the localization plugin in `app.json` with English and Arabic. **This only takes effect in a real build of the app, not in Expo Go**, so Arabic layout still has to be checked once a build exists.

## To add a word

1. Add it to `en.json` under the right screen.
2. Add its Arabic to `ar.json` in the same place.
3. Use it with `t('screen.word')`.

## To add a language later

Add a new file in `src/messages/`, add it to the list in `src/i18n/index.ts`, and add the language to `app.json`.
