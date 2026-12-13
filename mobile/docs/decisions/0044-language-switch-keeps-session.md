# 0044 — Changing the language keeps you signed in

**State:** Accepted (owner's bug report, 2026-11-14)   **Date:** 2026-11-14   **Updates:** [0023](./0023-in-app-language-switch.md)

**In plain words:** before this, changing the language in Settings always restarted the app, and the person came back signed out on the Welcome screen. Now a change that keeps the reading direction applies at once, with no question and no restart. Only a switch between English and Arabic (which read in opposite directions) still reloads the app once, and the person comes back signed in, on the Language screen.

## Why people were signed out
The pass was never lost: it stayed in the phone's secure storage. But every start (and every reload) opened the address `/`, which always showed the Welcome screen. Restoring sign-in happened in the background and never moved the person to the members' area. So a signed-in person who reopened the app had the same problem.

## What we decided
- **Same direction, no reload.** The saved choice is now "live" (`useLanguageChoice` in `src/lib/language-choice.ts`), so the words and the tick change at once. `needsReload` in `src/hooks/use-language-direction.ts` decides, and is tested.
- **Direction changes, one quiet reload.** The app asks once ("Switch to العربية? The app reloads once to turn the layout around. You stay signed in and come back to this page."), notes that a language reload is happening, turns the layout and reloads with `reloadAppAsync()`. React Native can only turn the whole layout between left to right and right to left when the app starts (`I18nManager`), so this one reload cannot be avoided.
- **Restore sign-in before the first screen.** `src/features/launch/start-up.ts` restores sign-in while the phone's launch picture is still up, for at most 3 seconds so a slow network never traps it. Then `/` sends a signed-in person to the members' area (`/members/home`), or back to Language in the Account tab right after a language reload. Signed-out people still see Welcome.
- **Back from Language after the reload (fixed 2026-11-14).** The reload opened Language as the only page in the Account tab, so Back fell through to the Updates tab. Now `/` lands with `withAnchor`, which puts the Account page under Language (the tab's first page, set by `unstable_settings` in `src/app/members/(home,horses,account)/_layout.tsx`). Language's Back always returns to the person's Settings page (`settingsHref` in `src/features/settings/settings-href.ts`, tested): the Account tab for owners and the admin, Account › Settings for a trainer. For a trainer Settings is not under Language after the reload, so Back puts it in Language's place with the "going back" slide.
- **No launch animation when signed in.** The crest glides into the Welcome screen's logo, which a signed-in person does not see, so it is skipped.
- **Security is unchanged.** Restoring uses only the pass in secure storage, checked the same way as before (`restoreSignIn` in `src/lib/auth`); an expired or invalid pass means signed out and the Welcome screen. The "language reload" note is not private (it is one flag in the same ordinary storage as the language) and is forgotten as soon as it is read.

## Pros (what we gain)
- No restart at all for most changes, and no lost sign-in for the rest.
- Reopening the app while signed in goes straight to the members' area, as people expect from any app.
- No new package.

## Cons and risks (what it costs)
- The launch picture can stay up to 3 seconds longer on a very slow network. If restoring finishes later, the person is moved to the members' area from Welcome. A link into the members' area opened during that time waits and opens after (added 2026-12-13).
- With only English and Arabic today, a change that keeps the direction is rare (for example "Same as my phone" to the language the phone already uses). It matters more when a third language is added.

## Other options we turned down, and why
- **Keep the Welcome screen and show the members' area after a delay:** Welcome would flash first, which is the bug the owner saw.
- **Change the words without reloading, even for Arabic:** the layout would stay left to right until the next start, so Arabic would read wrongly.
- **`expo-updates` `reloadAsync`:** it does not work in a development build, and `reloadAppAsync` does the same job.

## Reconsider when
A third language is added, or the language follows the account on every device (then it is saved on our server).
