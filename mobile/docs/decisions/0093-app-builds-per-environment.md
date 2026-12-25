# 0093 — The app is built three ways, and a build refuses the wrong settings

**State:** Accepted (lead's choice under the owner's standing instruction, 2026-12-20)   **Date:** 2026-12-20

**In plain words:** the same code is built as a development, a preview and a production app. Preview is a separate app on the phone, with its own name and ID, so testers on TestFlight and Google Play never touch the live app, server or data. A build stops by itself when it is given the wrong server or sign-in pool, so a test build can never be shipped as the live one.

## What we decided

- **`app.json` stays, `app.config.ts` is added.** `app.json` keeps everything that is the same in every build. Expo's own way to vary a build is a dynamic `app.config.ts` that starts from `app.json` ([Expo: app variants](https://docs.expo.dev/tutorial/eas/multiple-app-variants/)). Keeping `app.json` means the Expo commands that write to it (`eas init`, `update:configure`) and every doc that names it still work.
- **One setting picks the variant:** `APP_VARIANT` is `development`, `preview` or `production`, set in each profile of `eas.json`. On this computer, no value means development. A cloud build with no value stops.
- **Preview is its own app:** name "Al Leith Preview", ID and Android package `com.alleithracing.app.preview`, link start `alleithracing-preview://`. Production is the store app `com.alleithracing.app`. Development keeps `com.alleithracing.app`: it is never in a store, and a new ID would change 19 Maestro flows and the generated folder names (the deploy plan of 2026-12-20).
- **The public values come from the EAS environment** of the same name (`EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_COGNITO_USER_POOL_ID`, `EXPO_PUBLIC_COGNITO_CLIENT_ID`). They are public by design; no secret is ever put in them.
- **A guard in `app.config.ts`** (tested) stops preview and production builds that point at the wrong place, and development builds that point at a deployed one. The rules are in [environments.md](../environments.md).
- **Store builds remove risky Android permissions:** `SYSTEM_ALERT_WINDOW`, `READ_EXTERNAL_STORAGE` and `WRITE_EXTERNAL_STORAGE` (`android.blockedPermissions`), so Google Play needs no permission form. Since 2026-12-24 also the icon number and install referrer ones; the full list is in [releasing.md](../releasing.md#store-answers-already-in-appjson).
- **App client IDs are pinned too, and production is refused until it exists (2026-12-24, issue #552).** `KNOWN` in `app.config.ts` holds the server address, pool ID and app client ID of each environment. A quick fix (`eas update`) with no `APP_VARIANT`, or with one that does not match the values it came with, is stopped like a build.
- **Submit goes to Google Play's internal testing track** for both apps, never straight to the public.

## Pros

- A tester can never reach live data: their app, pool, server and database are all different.
- A wrong build fails in seconds on the build server, with a plain list of what is wrong, instead of after review in a store.
- Preview and the store app can sit on one phone.

## Cons and risks

- Two app records in each store to look after (the preview one is for testers only).
- The development build and the store app cannot be on the same phone (same ID).
- The guard knows only the addresses we have written into it: the day each stack exists, its public pool ID, app client ID and server address are added to `KNOWN` in `app.config.ts`. Production's pool and app client are still to come, and until then every production build is refused.
- `eas update` does not set `APP_VARIANT` by itself: the update command carries it (see [environments.md](../environments.md)). The guard cannot see the channel an update is sent to; a wrong channel is caught by the build mark, which is different for each kind of build.

## Other options we turned down, and why

- **One app that switches server on a hidden setting:** stores reject a binary that talks to a different backend for reviewers, and it adds attack surface.
- **Separate Expo projects per environment:** more to look after, and the update history and credentials would split for no gain.
- **Replace `app.json` with `app.config.ts`:** breaks the Expo commands that edit `app.json` and gives no benefit.

## Reconsider when

The server addresses or the region change, or a store asks to review the preview app.
