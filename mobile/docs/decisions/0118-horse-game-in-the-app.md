# 0118 — The horse game, in a tab of its own

**State:** Accepted (owner, 2026-12-24)   **Date:** 2026-12-24   **Related:** [0082](./0082-phones-only.md) (the app stays upright; the game is the one exception besides full-screen videos)

**Update 2026-12-24 (owner's choice):** the game left the public Home and has its own tab, **Game**, in the middle of the public menu. The tab shows how to play before the first race.

**In plain words:** anyone can play a short 3D horse race in the app. It opens with **Play** on the Game tab of the public menu. It needs no account and no internet, and nothing about the player is sent to us.

## What we decided

- **Where:** the Game tab, in the middle of the public menu, chosen by the owner from a [preview](https://claude.ai/artifact/7zEYwUkbGaSaS7JkJxW5eY). It has a picture from the game, the race's facts, **Play**, the best time on this phone and the three moves. For its first day the game was a card on the public Home; there was no room there to explain it.
- **One set of words:** the tab explains the moves with the game's own words. They are written in two places (`game/js/words.js` and `mobile/src/messages/`), and a test (`mobile/scripts/game-words.test.js`) fails when they differ.
- **How it opens:** full screen and sideways. The X, or Android's Back on the game's first page, returns to the Game tab and the phone goes upright again. Back during a race pauses it.
- **One turn in, one turn out:** the screen goes dark first and the phone turns behind it, so nobody sees the page under it turning. On Android the app asks through `expo-screen-orientation`. On an iPhone it uses the screen's own setting (`orientation`), because one request through that library turned an iPhone with iOS 27 three times (found 2026-12-24). Expo removed the doubled request in its version 59, so this can go back to one way for both phones after that upgrade.
- **How it is made:** a small web page with [three.js](https://threejs.org) (a free, widely used 3D library), in the top folder `game/`. `npm run build` there packs the page, the models and the sounds into **one file**, `mobile/src/assets/game/race-game.html`, which ships inside the app.
- **What shows it:** Expo's own web view, `@expo/dom-webview`. It was already in the app as a part of Expo, so the game needs no new native package. Until now it was not in our own package list; it is now, with `expo-asset`, which was there the same way.
- **Safety:** the page may run only its own script and may not reach the internet (a Content Security Policy written by the build). The app listens to three messages only: ready, close and save.
- **Kept in step:** a test (`mobile/scripts/game-packed.test.js`) fails when the game was changed but not packed again. It is a test and not a new command in `package.json`, because a changed command there gives the app a new build mark, and installed apps then stop getting over-the-air updates.
- **What is kept:** the best time, the number of races and the sound settings, on the phone only.

## Pros (what we gain)

- The game can be fixed with an over-the-air update, because it is a file and not native code. Something new in it ships in a store build ([releasing.md](../releasing.md), rule 7).
- One game for both phones, easy to try in a browser while making it.
- No betting, no odds, no coins, no ads and no account, so no extra store rules.

## Cons and risks (what it costs)

- The public menu now has five items, the most it should have.
- The app grows by about 6 MB.
- A web view is a little slower than a native game. The game lowers its picture quality by itself when a phone is slow; a real older Android phone has not been tried yet.
- `@expo/dom-webview` is made for Expo's own web parts. A new Expo version may change it, so the game is checked at every Expo upgrade.
- The iPhone does not vibrate in the game: a page cannot ask for it, and the package that can is a new native one.

## Other options we turned down, and why

- **`react-native-webview`:** does the same, but is a new native package, so it needs a new build and its own upkeep.
- **`expo-gl` with `expo-three`:** still asks for a much older three.js.
- **Unity or another game engine:** adds tens of megabytes and a second way of building the app.
- **A game on a website:** needs internet, and would send the player out of the app.

## Reconsider when

The game grows past one race, needs scores shared between people, or a new Expo version changes the web view.
