# 0087 — Horse details: breed, colour, sire and dam

**State:** Accepted (owner's choice, 2026-12-19). Server and app built 2026-12-19.   **Date:** 2026-12-19

**Update 2026-12-23:** The translation provider chosen later is OpenAI ([0105](./0105-ai-translation-on-the-server.md)); these horse details are not translated.

**In plain words:** when a trainer adds or edits a horse, they can also say its breed, its colour, its sire (father) and its dam (mother). All four are optional. The breed is picked from a short list; the other three are short free text. Everyone who sees the horse sees these details.

## What we decided

- **Breed** is one of four: Thoroughbred, Arabian, Quarter Horse, Other. A word outside the list is refused (400), with the exact capitals shown here.
- **Colour** is free text, 1 to 40 characters. **Sire** and **dam** are free text, 1 to 80 characters. The server trims the spaces at both ends; text that is only spaces is refused.
- **All four are optional.** Sending `null`, or leaving a detail out, means "not set". Because the app sends the whole horse when it edits (R9), leaving a detail out also clears it.
- **Same people, same rules as the rest of the horse.** `POST /horses` and `PATCH /horses/:id` take the four new fields next to name, country bred, sex and year foaled. Only the trainer who added the horse changes it. The name rules stay: a horse with wins keeps its name (409), a taken name is refused (409), and a new name makes a new link. Nobody is notified of an edit.
- **Every horse read shows them:** the list, one horse and the answer to an edit all carry `breed`, `colour`, `sire` and `dam`, each `null` when not set. No other answer embeds these details; a race or update names its horse and nothing more.
- **The database repeats every limit** (`horses_breed`, `horses_colour`, `horses_sire`, `horses_dam`), each with a test, so a bug in the server cannot save a bad value.
- **Arabic is not asked here.** These details are names and short facts, so the trainer writes them once. Arabic for public content is the system admin's, and translating text by AI when it is saved is a later, separate piece.

## How it is held

- One new column, `horses.breed`. The columns `colour`, `sire` and `dam` already existed, empty and unchecked; this change only starts using them and adds their checks.
- The breed list is held as a database check with the same four words as the server's list, the same way `sex` and the country bred are held (see `src/database/schema/stable.ts`). A test reads the list from the server and gives each word to the database.
- The checks for the free text also refuse leading or trailing spaces, so what is stored is always trimmed.

## Pros

- A trainer can describe a horse more fully, and owners and the admin see it without asking.
- The fixed breed list keeps the data clean, so a filter or a count by breed works later.
- Optional fields mean nothing changes for horses already in the stable: they show `null` until a trainer fills them in.
- No new table and no new address: the same two addresses carry the details.

## Cons and risks

- A check list cannot be extended without a migration. Adding a breed later is one small migration and one word in the server's list.
- A trainer cannot say a breed that is not in the list; they choose "Other" and the colour or other details carry the rest.
- Free text can hold anything within the length. The app shows it as plain text, never as formatting; the server does not judge what the words mean.
- The migration adds checks to columns that already existed. It would fail on a database that holds old text in `colour`, `sire` or `dam`; none of ours does, since nothing could write them until now.

## Other options we turned down, and why

- **A Postgres enum for the breed:** adding or removing a value is awkward to undo, and the repository already holds `sex` and the country bred as text with a check. One pattern is simpler to learn and to change.
- **A breeds table with a link:** more to build and to keep in step for four fixed words; worth it only if the owner wants the list edited from the app.
- **Free text for the breed:** easier to type but gives "Arab", "arabian" and "Arabian" as three values.
- **A list of sires and dams:** the owner asked for free text, and the real names are too many and too varied to list.
- **Refusing `null` and asking for the field to be left out:** the owner's rule is that a null clears, which is also the plainer thing for the app to send.

## Reconsider when

- The owner wants the breed list edited from the app, or more breeds are needed.
- Owners start to filter or search horses by breed, colour or parents, which would need an index and perhaps clean-up of the free text.
