# Releasing (getting the app to phones)

**In plain words:** a "release" is a new version that people can download. We build it in the cloud, check it, and send it to the App Store and Google Play. Small fixes (words, images, screen code) can reach phones faster without a new download.

**State:** planned. Nothing here has been run yet.

## The pieces

| Piece | Tool | When |
|---|---|---|
| Build and sign the app | EAS Build (`eas build`) | Every store release, and when phone features change |
| Send to the stores | EAS Submit (`eas submit`) | After a production build passes the checklist |
| Quick fixes | EAS Update (over the air) | Words, images and screen code only. Never for new phone features. |
| Developer version of the app | `expo-dev-client`, `npx expo run:ios` (on this Mac) or `eas build --profile development` | Only when a trigger in [decision 0011](./decisions/0011-expo-go-until-needed.md) happens. Until then, Expo Go. |

## Build types (`eas.json`, to be created)

`development` (developer version), `preview` (testers), `production` (the stores; build number goes up by itself). Each has its own settings. See [environments.md](./environments.md).

## Version numbers (Semantic Versioning)

- The version people see is in `app.json` (`version`), changed on purpose: big change = first number, new feature = second, fix = third.
- The build number is raised by EAS, not by hand.
- A quick fix over the air only reaches builds of the same "runtime version".

## Release checklist

1. Everything in "Definition of done" in [testing.md](./testing.md) passes.
2. "Before any release" in [security.md](./security.md) is done, and [maintenance.md](./maintenance.md) update check is current.
3. The production build uses production settings only. Check it in a preview build first.
4. Store listing, screenshots and privacy answers are ready in English and Arabic, and match what is really collected. Apple and Google policies are checked (see [standards.md](./standards.md)).
5. Tag the release in git.

## Before the first release

The app needs its own bundle ID (iOS) and package name (Android), a real icon and launch picture, and the Maestro flows pointed at that ID instead of Expo Go. Also decide tablet rotation: see [responsive.md](./responsive.md).
