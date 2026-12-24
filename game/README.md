# The horse game

**In plain words:** a short 3D horse race that anyone can play in the app, from the Game tab of the public menu. It is a small web page. One command packs it into a single file that ships inside the app, so it works without internet. Why it is built this way: [decision 0118](../mobile/docs/decisions/0118-horse-game-in-the-app.md).

## Play it on this computer

```bash
cd game
npm install                      # once
python3 tools/serve.py           # then open http://127.0.0.1:8095
python3 tools/serve.py --phone   # for a phone on the same Wi-Fi: http://<this computer's address>:8096
```

## Put a change into the app

```bash
npm run build                    # writes mobile/src/assets/game/race-game.html
```

`npm run check` in `mobile/` fails when this step was forgotten. It also fails when the words for the three moves or the race's facts differ between `js/words.js` and the app's Game tab (`mobile/src/messages/`). Finish all changes first and pack once: every packed copy adds about 4 MB to the repository's history.

## Where things are

| What | Where |
|---|---|
| The page, its look and its words (English and Arabic) | `index.html`, `game.css`, `js/words.js` |
| The rules: speed, lanes, jumps, boost, the rivals | `js/rules.js`, `js/course.js` |
| Putting it together: menu, countdown, race, result | `js/main.js`, `js/hud.js` |
| The camera | `js/camera.js` |
| Horses and riders | `js/runners.js`, `assets/models/` |
| The course, the stand, the sky, the fences | `js/ground.js`, `js/scenery.js`, `js/sky.js`, `js/pieces.js` |
| Dust, sparkles, wind | `js/effects.js` |
| Sound | `js/sound.js`, `assets/sound/` (made by our own code, no bought or copied music) |
| Slower phones | `js/quality.js` (starts from what the phone can do, then lowers the picture if the race is not smooth) |
| Talking to the app (language, saved best time, Close) | `js/host.js` on this side, `mobile/src/features/game/` on the app's side |
| The Game tab in the app: Play, best time, how to play | `mobile/src/features/game/game-page.tsx` |
| three.js, the 3D library, with its licence | `vendor/three/` |

The Blender originals of the horse, the rider and the course are large and stay in a private repository.

## Checks

Run the first server above, then:

| Check | What it proves |
|---|---|
| `node tools/check-camera.mjs` | On eight screen sizes the player's horse is always in view, never under a button, and the next fence is seen in time |
| `node tools/check-hands.mjs` | Every button and swipe, pause, leaving the app and coming back, upright and sideways |
| `node tools/check-sound.mjs` | Every sound plays, none is missing, and it never crackles |
| `node tools/check-speed.mjs` | How many pictures a second, at each quality |
| `node tools/balance.mjs` | The race is fair: doing nothing loses, playing well wins |

## Rules

- No betting, odds, coins, ads or accounts. Nothing about the player leaves the phone.
- Horse names are real stable horses only with the owner's yes; the rivals are numbers.
- A picture or sound from someone else needs a licence that allows it, written down here.
