# 0116 — Our server refuses rude words in what members write

**State:** Accepted (built in the server and the app 2026-12-24; issue [#206](https://github.com/scottii333/al-leith-racing/issues/206))   **Date:** 2026-12-24   **Builds on:** [0075](./0075-reports.md) (reports) and [0076](./0076-community-rules.md) (community rules)

**In plain words:** when a member writes something others will read, our server looks for words on a short list of insults, hate words and sexual words, in English and Arabic. If it finds one, nothing is saved and the member is asked to change the words.

## Context

Apple's [guideline 1.2](https://developer.apple.com/app-store/review/guidelines/#user-generated-content) asks an app where people post for four things. We had three: a way to report, a way to remove an abusive member, and contact details. The missing one was "a method for filtering objectionable material from being posted to the app".

## Decision

- **Our own list** in `backend/src/common/blocked-words.ts`. A word is on it only when, in a racing app, it is nearly always abuse, hate or sexual.
- **Whole words only**, so Scunthorpe, Sussex, Ascot and "cockpit" pass.
- **It sees through simple tricks:** capitals, accents, stretched letters, `@`, `1`, `0` and `$` used as letters, look-alike fonts, invisible characters; in Arabic also vowel marks, stretched lines, letters people write either way, and "and", "the" or "O" joined to the word.
- **Real names and everyday words win over the list.** Left out on purpose: names (Dick, Fanny, Hooker, Kike, the Korean name part "gook"), vet and stable words (spastic, bastard strangles, Maine Coon) and "retard", which is French for "late". A few ordinary words the loose matching would catch are named as exceptions, such as Wessex, Alex and the saying "بلغ السيل الزبى".
- **Where:** everything behind the community rules, because that is what one member writes for others: comments and replies, an update's words, a win, a horse and a race, on adding and on editing. Every text box of those forms is checked, so a box added later is covered too.
- **For every role**, the system admin too, as with the community rules.
- **The answer** is **400**. `fields` names each box to change, and the word itself is never repeated, so it reaches no log:

  ```json
  { "statusCode": 400, "error": "Bad Request", "message": "Some words are not allowed. Change them and try again.", "errorCode": "words_not_allowed", "fields": ["description"] }
  ```

- **"Not found" and "not allowed" (403) come first**, so the filter tells nobody that something they cannot see exists.
- **In the app** every form shows the same line where it shows any refusal: "Some words are not allowed. Change them, then try again." What was typed stays in the box. It does not mark the box: these forms are short, and our server's `fields` is there if that turns out not to be enough.
- **The same post sent again** (a retry after a lost connection) still answers the first post, even if the list has grown since.

## Not checked, and why

| Words | Why not |
|---|---|
| The explanation in a report | People must be able to quote what they report. Only the system admin reads it |
| Members' names, race days, the public pages | Only the system admin writes them, and the admin is the one who removes bad content |
| Photos and videos | A word list cannot read them. Reports and the admin's Remove cover them |
| What was saved before | It stays until someone edits or reports it. An edit must pass the filter, even when the rude word was already there |

## Good and bad

- Good: no cost, no new package, no outside company reads members' words, and an answer in well under a millisecond for normal text.
- Good: a refusal is clear, and the person can fix it at once.
- Bad: a list only knows its own words. It misses letters set apart ("f u c k"), missing letters or stars, letters from other alphabets that look the same, other languages, Arabic words with other parts joined to them, and polite words used to hurt. Reports stay the answer to those.
- Bad: a few honest uses are refused: "oilseed rape" ("rapeseed" passes), "pussy willow", "bitch" for a dog, the Māori name Paki and the scholar Muslim ibn Khalid al-Zanji.
- Bad: the words of a new update are checked after its photos or video are sent, so a refused post sends the files again.
- Bad: changing the list needs a new server version. The app needs no update.

## Other options we turned down, and why

- **A ready-made word package:** big lists refuse racing names and vet words, and their Arabic is thin.
- **An AI service that judges each text:** it understands more, but it costs money per post, slows each one down and sends members' words to another company.
- **Replacing the word with stars:** the insult stays readable, and the writer learns nothing.
- **Checking in the app only:** the app is never trusted, and an old app would skip it.

## Still to do

- The owner and an Arabic speaker read the list.

## Reconsider when

Reports show rude words that pass, a member is refused for honest words, or Apple or Google asks for more than a word list.
