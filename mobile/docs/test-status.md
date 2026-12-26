# What was tested, and when

> Made by `node scripts/what-to-test.mjs`. Do not edit by hand.

**In plain words:** each row is one part of the app, and each date is the last day it passed on that kind of phone. "never" means there is no proven result there yet, and "-" means that phone is not needed for it. A later change can make a test needed again: the script says which ones ([testing.md](./testing.md#before-you-test)).

## Screen tests: a tool taps through the app

| What | iPhone, iOS 26 | iPhone, iOS 27 | Android | Real phone | Note |
|---|---|---|---|---|---|
| Welcome, the bottom menu and opening Search | 2026-12-24 | never | 2026-12-25 | - | iPhone, iOS 26: one of four runs lost a tap of the test tool; five cold starts with quick taps were fine. Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| Team: the countries, and a trainer's sheet | 2026-12-18 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| Wins: the results, the filters and a win's report | 2026-12-18 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| Home's latest result opens its race report | 2026-12-18 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| Search: quick picks, typing, the chips and no results | 2026-12-24 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| The horse game: open it, race, pause and leave | 2026-12-24 | - | 2026-12-25 | - | iPhone, iOS 26: a whole race too: the best time shows on the tab after it. Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| A signed-in person visits the public pages and comes back | 2026-12-21 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| Pages opened from a link, and where Back goes | 2026-12-18 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| Sign in: the form, its messages, and a real sign-in | 2026-12-24 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| Forgot password and the 60-second wait for a new code | 2026-12-24 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| The Community rules before the members' area | never | - | never | - |  |
| The Face ID or fingerprint switch when the phone has none set up | 2026-12-19 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| Delete my account: the page, the empty box and a wrong password | 2026-12-24 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| The trainer's main pages and Sign out | 2026-12-24 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| Horses, a horse's page, profiles and the Trainers list | 2026-12-24 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| The owner's Updates: search, the filter and unseen videos | 2026-12-24 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| The owner's Horses: search, sort and filter | 2026-12-24 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| The owner's Races, a race's page and its trainer | 2026-12-24 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| An owner's like and comment stay after signing in again | 2026-12-20 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| Seen by: the trainer sees who watched, an owner never does | 2026-12-24 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| Write, change and delete a comment, also as the admin | 2026-12-20 | never | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| Reply to a comment, change the reply and delete it | 2026-12-20 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| An update's likes and comments, New update, Notifications and Settings | 2026-12-24 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| Post an update with two photos, a feeling and words | 2026-12-24 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| Change and remove an own update | 2026-12-20 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| A profile photo and a horse photo: add, see and remove | 2026-12-24 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| A trainer adds a horse; the same name is refused | 2026-12-24 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| A trainer changes and removes a horse | 2026-12-24 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| A trainer adds, changes and removes a race | 2026-12-24 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| A trainer adds, changes and removes a win of a horse | 2026-12-24 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| An owner reports an account and the admin closes the report | 2026-12-20 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| A trainer reports a comment and the admin removes it | 2026-12-24 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| The admin's Members, a member's page, Correct name and Invite | 2026-12-24 | - | 2026-12-25 | - | iPhone, iOS 26: its server was older than the merged one. Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| The Admin record: its lines and its filter | 2026-12-20 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| Content, Trainers: search, the checks, hide and bring back | 2026-12-24 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| Content, Horses: add, change, hide and bring back | 2026-12-24 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| Content, Wins: search, the checks, hide and bring back | 2026-12-24 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |
| Content, Stable numbers: change a figure and put it back | 2026-12-24 | - | 2026-12-25 | - | Android: Android 15 emulator, full round of 25 Dec (app code of 3eb52e1d) |

## Checked by hand: no tool can do these

| What | iPhone, iOS 26 | iPhone, iOS 27 | Android | Real phone | Note |
|---|---|---|---|---|---|
| The game turns the phone sideways once, and back once on leaving | 2026-12-24 | 2026-12-24 | 2026-12-24 | **failed 2026-12-24** | iPhone, iOS 27: filmed from the Game tab: one turn when it opens, one when it closes. Real phone: an iPhone turned twice. The fix has not been tried on a real phone yet. |
| The unlock screen comes up over a running game | - | never | never | never |  |
| A full-screen video turns sideways and comes back | never | never | never | - |  |
| Unlock with Face ID or a fingerprint: on opening, after a minute away, over open sheets and before a link | 2026-12-23 | - | 2026-12-23 | 2026-12-23 | Real phone: an iPhone, only the lock over open sheets. |
| The picture of the app in the phone's app switcher | never | - | 2026-12-25 | - | Android: Android 15 emulator, signed in: empty after Home, swipe and another app, dark, Arabic, full-screen video; shows again after sign-out. Straight to recent apps shows the live page (0126). Android 12 and older, split screen and real phones not tried. |
| Photos and videos leave the phone without the place where they were taken | 2026-12-24 | - | 2026-12-24 | never | iPhone, iOS 26: HEIC, JPEG and MP4, looked into the files before and after Post. Android: two JPEG and one MP4, looked into the files before and after Post. |
| A push arrives on the phone and a tap opens its page | - | - | - | never |  |
| The question and the card that turn notifications on | 2026-12-22 | - | - | - |  |
| The main pages with the screen reader (VoiceOver, TalkBack) | - | - | never | never |  |
| Arabic runs from right to left when the phone is in Arabic, also after a restart | 2026-12-24 | - | 2026-12-24 | - |  |
| A visitor opens the privacy policy, the terms and Contact us from the end of Home, once on a double tap, in English and Arabic | never | - | never | - |  |
| A word that is not allowed is refused in a comment, update, horse, race and win, and what was typed stays | 2026-12-24 | - | 2026-12-24 | - |  |
| The admin really deletes a made-up account | 2026-12-24 | - | 2026-12-24 | - | iPhone, iOS 26: its server was older than the merged one. Android: not certain which server version it ran on. |
| A review account is invited with the switch, and shows its label | never | - | never | - |  |
| A member really deletes their own made-up account | never | - | never | - |  |
| A password is really changed (use a throw-away one): this phone stays signed in, another one is signed out | 2026-12-24 | - | 2026-12-24 | never | iPhone, iOS 26: changed twice; the phone stayed signed in and its new pass was renewed at once. Android: as the other phone: signed out by itself at the first pull-down after its pass ran out. |
| An invited person sets a password from the email and agrees to the rules | - | - | - | never |  |
| Cancel or Back while a form saves or sends a photo | never | - | never | - |  |
| A choice, date or time card opens under its box and never over it | never | - | never | never |  |
| The members' menu shrinks while a page scrolls and is out of the way while typing | 2026-12-16 | - | 2026-12-16 | 2026-12-16 | Real phone: an iPhone. |
| Pulling a page down asks our server again, with one loading sign | never | - | 2026-12-24 | - | Android: the owner's Updates page, filmed. |
| A double tap on a photo likes the update | never | - | never | - |  |
| The admin drags the trainers into a new order | never | - | never | - |  |
| Add race and New update for a trainer who has no horse yet | never | - | never | - |  |
| The release build opens, also without internet, and a link, Arabic, dark and Share work | - | - | 2026-12-24 | never |  |
| Members' photos and notifications leave the phone at Sign out | - | - | - | - |  |
