# Sign-in screen

**In plain words:** the screen where a member types their email and password to sign in. Amazon Cognito checks the password; then our API says who the person is and what role they have (since 2026-12-15, [issue #128](https://github.com/scottii333/al-leith-racing/issues/128)).

**Where to find it:** the address is `/sign-in`. The **Sign in** item (a person icon) in the public bottom menu opens it, on every public page (since 2026-12-15, [decision 0059](./decisions/0059-public-menu-sign-in-and-search.md); before, it was a button at the top of Home, Team and Wins). The screen which **slides up from the bottom and covers the whole screen**. The Close button in the top corner puts it away. (Before 2026-11-07 it was a smaller sheet; the owner chose this "Race Day" design from three previews.)

## What the user sees and can do

1. **The photo of the stable's latest win that has one** fills the screen, darker towards the bottom so white words can be read. Today it is Al Laith at Abu Dhabi. When a newer win with a photo is added to the app's data, the photo changes by itself. With no win at all, the form shows on the dark background.
2. At the top: the stable's **logo** on a light tile and a **Close** button (Liquid Glass on newer iPhones, a solid white pill elsewhere).
3. Lower down, over the photo: a small line saying **which win the photo shows** (horse · place · date), the **"Welcome back"** heading and **"Sign in to Al Leith Racing"**.
4. A rounded **card** with the **Email** box, the **Password** box with a **Show / Hide** word, a **"Forgot password?"** button (it opens [Forgot password](#forgot-password)) and a wide **Sign in** button. Sign in checks the email and password with Amazon Cognito, asks our API for the person's profile (`GET /me`) and opens the [members' area](./members-area.md). A first sign-in with an invitation password opens [Set your password](#set-your-password-after-an-invite) instead. There is no role choice: the role comes from our API, set by the system admin, never from the phone or the sign-in pass ([decision 0027](./decisions/0027-trainer-and-owner-roles.md), [decision 0028](./decisions/0028-real-sign-in.md)). If something is wrong, one plain message shows above the button: an email that does not look like one, an empty password, "The email or password is not right", "Too many tries in a short time" (wait a few minutes; the sign-in service turns away many tries in a row), "This account does not have access yet", that the service is not available right now, or that the app could not reach Al Leith Racing. For Cognito's steps, "Could not reach" shows only when the phone truly cannot reach Cognito; a fault inside the app says "not available right now" instead, so nobody checks their Wi-Fi for nothing ([issue #184](https://github.com/scottii333/al-leith-racing/issues/184)). "This account does not have access yet" means the password was right but our API has no active profile with a role for it (not invited yet, or removed); the app then signs out of Cognito again. Every role gets in the same way, by their own account: since 2026-12-15 a trainer needs no place on the public Team page ([decision 0063](./decisions/0063-public-content-and-app-accounts-apart.md)). The Sign in button shows a spinner and ignores more taps while it waits. While it waits the boxes, "Forgot password?" and Close do nothing, so a second screen cannot open under it. The message goes away with the first key typed, and each box stops at 256 characters (Cognito's limit). "Forgot password?" carries the typed email over (kept only in memory, never in the screen's address), and so does Cognito's own reset request when an admin reset the password (2026-12-20).

**Keyboard behaviour:**

- The email box brings up the email keyboard (with `@`), with no automatic capital letters and no autocorrect.
- The "next" key moves from email to password. The "done" key on the password box closes the keyboard.
- The phone can offer to fill in a saved email or password.
- When the keyboard opens, the win line, "Welcome back" and "Sign in to Al Leith Racing" fade out and only the card moves up, so the boxes and the button stay above the keyboard, even on the smallest phone. When the keyboard closes, the words fade back. People with Reduce Motion on see them go and come back without the fade.
- The part of the page that moves always starts below the logo and Close. Its top edge is measured from the logo and Close row itself (which already allows for the notch and for larger text), not typed in. So even if the card is taller than the space left (a very small phone with very large text), it scrolls and is cut off below that row, never under the buttons.
- Why the words go away instead of moving: on the iPhone 18 Pro they slid under the logo and Close and overlapped them (fixed 2026-11-14). Hiding them while typing is the simplest fix that works on every phone size, in Arabic and with larger text, and it leaves more room for the form. The heading is still read by screen readers when the screen opens.
- iPhone starts the fade as the keyboard starts to slide. Android only reports the keyboard after it has opened, so there the fade starts a moment later. On Android the page also shrinks above the keyboard by itself (see [responsive.md](./responsive.md), "Forms move above the keyboard").
- Tapping outside a box while the keyboard is up closes it, and a tap on a button still works the first time.

## The Face ID question after sign-in

Built 2026-12-19 ([decision 0084](./decisions/0084-face-id-question-after-sign-in.md), rule R31). After a password sign-in (Sign in, Set your password, or Forgot password), once the members' area is open, a small dialog shows: **Use Face ID next time?** On Android it says **Use fingerprint or face next time?** The buttons are **Not now** and **Turn on**. If the person must first agree to the community rules, the question comes after **I agree**.

- **Once only:** each person is asked once on each phone, written down when the question shows. Not now, closing the app or signing out never brings it back; Settings still has the switch.
- **Not asked** when the unlock is already on, when the phone has no Face ID or fingerprint set up, or when the app only brings the saved pass back (opening the app, coming back from the background).
- **Turn on** does what the Settings switch does: one successful scan, then the unlock is on.
- Code: `takeFaceIdQuestion` in `src/lib/auth/index.ts`, the note in `src/lib/auth/biometric-unlock.ts`, the question in `src/features/members/face-id-question.tsx` (drawn with `src/components/ui/confirm-dialog.tsx`), started from `src/app/members/_layout.tsx`.
- **Checked:** by tests (`src/lib/auth/face-id-question.test.ts`). The question itself and the scan need a phone with a face or fingerprint set up, so it is part of the check on the owner's own phone.

```mermaid
flowchart LR
  signin["Password sign-in"] --> rules{"Rules to accept?"}
  rules -->|"yes"| agree["Community rules, I agree"]
  rules -->|"no"| members["Members' area"]
  agree --> members
  members --> ask{"Unlock off, phone ready, never asked?"}
  ask -->|"yes: written down as asked"| q["Use Face ID next time?"]
  ask -->|"no"| stay["Nothing shows"]
  q -->|"Turn on: one scan"| on["Unlock on"]
  q -->|"Not now"| stay
```

## Staying signed in

When the app opens (or reloads after a switch between English and Arabic), it first signs the person back in from the Cognito pass kept in the phone's secure storage and asks our API for their profile again, while the launch picture is still up (at most 3 seconds). A good pass opens the members' area straight away, with no Welcome screen; after a language reload it opens the Language screen again. An expired or invalid pass counts as signed out and opens Welcome.

- **Every return from the background** (not the Face ID prompt, Control Center or the app switcher) asks our API again, so a role the system admin changed, or a removed account, takes effect without a new sign-in. A removed account is signed out (2026-12-15).
- **One bad answer never signs anyone out (2026-12-20).** Our API's "who is this" answer ends the session only when it says the account is not there (404) or refuses the pass twice in a row (a first 401 is asked once more, since a clock slip or a deploy can cause one alone). A busy server, a gateway refusal or a bad request keeps the session and the pass, and the app tries again at the next return. Likewise, Cognito signs the person out when it says the pass is no good (not authorized, user not found, cancelled, reused or reset by the admin); a busy Cognito or a fault in the app only keeps the pass for a later try.

- **Slow network:** if restoring takes longer than the 3 seconds, Welcome shows and the person is moved into the members' area as soon as it ends. A link or tapped notification into the members' area during that time waits on Welcome and opens straight after, in its own tab, instead of being lost on the public Home (2026-12-13). With Face ID on, a tapped notification waits for the unlock in the same way (since 2026-12-25; before, the person landed on Updates).
- **Deleted and installed again (2026-12-24):** the app opens signed out and asks for the password, with Face ID off and its question asked afresh. A normal update keeps the person signed in. How it tells them apart: [security.md](./security.md), "Signing in and storage on the phone".
- **Opened without internet:** the pass cannot be checked, so the person starts signed out. Each time they come back to the app, it tries the kept pass again. Losing the internet while signed in keeps the person signed in. Nothing is asked of the person (2026-12-13).

Code: `src/features/launch/start-up.ts`, `src/app/index.tsx`, `restoreSignIn` in `src/lib/auth` ([decision 0044](./decisions/0044-language-switch-keeps-session.md)).

## Opening the app with Face ID or fingerprint

Built 2026-12-05 ([decision 0013](./decisions/0013-sign-in-and-biometrics.md)). Turned on in Settings, under Sign-in.

- When the app opens and the person is still signed in with the unlock on, an **unlock screen** shows instead of the members' area: the same win photo as on this screen, "Welcome back" with the person's own name under it (from the signed-in session, never typed), an **Unlock with Face ID** button (Touch ID on an iPhone with a fingerprint; on Android, fingerprint, face unlock or both) and **Use another account**. Until 2026-12-15 a line under "Welcome back" said "Use Face ID to open Al Leith Racing"; the button already says it.
- The phone asks for the face or fingerprint only when the person presses the button (the owner's choice, 2026-12-21, [decision 0109](./decisions/0109-unlock-asks-only-on-tap.md)); before, it asked by itself on opening. A cancel leaves the screen there, and the button asks again. With no win to show behind it, the screen is the dark cover with the same button and link (issue #586).
- **Use another account** (until 2026-12-19 "Use password instead") signs out on this phone and opens this Sign in screen. While it signs out the link shows a spinner and the unlock screen stays up until Sign in has slid over it (2026-12-22), so the Welcome page never shows in between (`setSwitchingAccount` in `src/features/launch/app-lock.ts`). Signing out also turns the Face ID unlock off, as it always did.
- If a new face or fingerprint was added to the phone since, the app signs out at once, turns the unlock off, says so and asks for the password. Closing the app at that message does not get anyone in.
- The same happens on a phone where every face or fingerprint was removed (on Android the phone then refuses the question with an error, which used to leave the person on the unlock screen with no way but "Use another account"). A cancelled question on a phone that still has a face or fingerprint only keeps the lock (2026-12-20).
- **Each failed question is told apart (2026-12-20, `classifyReadError` in `src/lib/auth/biometric-unlock.ts`):** a cancel, a timeout or a busy prompt only keeps the lock; too many wrong tries (lockout) keeps the lock and offers "Use password"; a face or fingerprint that is gone, changed or whose key the phone invalidated signs the person out (the "changed" message); any other fault keeps the lock and says "Could not unlock. Try again." The password way in is on the screen every time. The phone gives only a message, no error code, so the words are matched; the tests list each one.
- **Coming back after a while (2026-12-20, audit S-20):** when the app has been in the background for 60 seconds or more and Face ID is on, the unlock screen covers the app where it was (a cover, not a page, so the person's place and any draft stay), and waits for the button. A shorter stay, the Face ID prompt itself and the app switcher do not ask. Cancelling keeps the cover; "Use another account" signs out as before (`src/features/launch/relock.ts`, the cover is `lock-cover.tsx`). Since 2026-12-23 the cover also sits above any sheet or popup that was left open: a full-window layer on iPhone and its own window (a Modal) on Android, with the keyboard closed. The unlock screen's own alerts still show on top. A system alert that was already open when the app was left can still show above the cover, but its buttons do nothing while the app is locked (`guard-alerts.ts`). On Android the cover also turns the clock white, and an alert with a Cancel closes with the phone's Back, as a tap on Cancel does. A link or a tapped push that arrives while the app is locked, or about to be, is held and opens after the unlock (`held-page.ts`), so no screen opens above the lock.
- **Leaving the app on an iPhone (2026-12-24):** a plain cover with the crest shows in the app switcher instead of the members' pages, with or without Face ID. It lifts on return; after 60 seconds or more with Face ID on, the unlock screen is drawn first, so nothing shows in between. More: [security.md](./security.md), "Face ID and fingerprint".
- **Leaving the app on Android (2026-12-24):** the recent-apps screen shows an empty page instead of the members' pages, from sign-in until sign-out, with or without the fingerprint lock. Android 12 and older can still show the last page after a swipe ([decision 0126](./decisions/0126-android-recent-apps-hide-members-pages.md)).
- **Browse as visitor (2026-12-23, [decision 0113](./decisions/0113-browse-as-visitor-from-unlock.md)):** the X at the top of the unlock screen opens the public Home without signing out. The members' area stays locked, so Account leads back to the unlock screen.
- A switch between English and Arabic reloads the app, but does not ask again.
- **When the phone cannot read whether the unlock is on (2026-12-24),** the app locks, because a fault must never open it. Pressing Unlock reads it again: off opens the app, on asks for the face or fingerprint. "Use another account" and the password work as always, and signing out clears the damaged note, so nobody is locked out for good.
- A link straight into the members' area also goes to the unlock screen first. A tapped notification waits there and opens its page, in its own tab, straight after the unlock.
- Signing in with the password (after an expired pass, for example) opens the app without asking for Face ID straight after.
- The unlock belongs to the person who turned it on: the phone keeps their profile id with it. When someone else signs in with a password on that phone (or the app brings back their pass after a sign-in that was cut short), the unlock turns off before the app opens; the app reads the switch only after bringing the pass back, so the first person's face can never open the second person's account. The same person signing in again keeps it on. A switch turned on before 2026-12-15 has no name, so it turns off at the next password sign-in ([issue #185](https://github.com/scottii333/al-leith-racing/issues/185)).
- The lock opens only after a password sign-in has rebuilt the session from the new Cognito pass and our API: Sign in, Set your password and Forgot password. Before 2026-12-15, Set your password and Forgot password left it on, because the members' session kept on the phone could belong to someone else (found in the security review of the Forgot password screen). Now a new sign-in always replaces the earlier session, and a failed one ends it.
- **The name comes from the phone (2026-12-20, [decision 0107](./decisions/0107-biometric-name-from-the-phone.md)):** `expo-local-authentication` says whether the phone has a face or a fingerprint, so the Settings switch, the unlock button and the "next time?" question say Face ID, Touch ID, fingerprint, face unlock or fingerprint or face. It is a native module: dev, Preview and TestFlight builds must be rebuilt, and an old build keeps the old words. Code: `src/lib/auth/biometric-kind.ts`, `src/hooks/use-biometric-name.ts`.
- Code: `src/features/launch/unlock-screen.tsx`, `src/features/launch/app-lock.ts`, `src/lib/auth/biometric-unlock.ts`.
- **Checked (2026-12-05, iPhone 18 Pro simulator, English, light):** with no Face ID set up, the switch says so and stays off (Maestro `.maestro/face-id.yaml`). With Face ID set up, the switch turns on; the next launch shows the unlock screen; Unlock opens the members' area; "Use another account" (then called "Use password instead") signs out and opens Sign in.
- **Needs a real iPhone and Android phone:** the simulator gives back the protected value without asking for a face (the package's own notes say so), so the Face ID prompt itself, a cancel, and "a new face was added" can only be seen on a real phone. They are covered by tests (`src/lib/auth/biometric-unlock.test.ts`) and are part of the device check before a release.

## Flow (what a tap does)

```mermaid
flowchart LR
  home["Public menu: tap Sign in"] --> screen["Sign in slides up, full screen"]
  screen --> photo["Latest win photo (from the wins data)"]
  screen --> form["Card: Email, Password, Sign in"]
  form -->|"tap a box: keyboard opens"| typing["Win line and heading fade out; card moves above the keyboard"]
  typing -->|"keyboard closes"| form
  form -->|"tap Show"| reveal["Password becomes visible, label becomes Hide"]
  form -->|"tap Sign in: Cognito, then our API"| rules{"Rules to accept? (GET /me)"}
  rules -->|"yes"| crules["Community rules"]
  crules -->|"I agree"| members["Members' area /members/home"]
  rules -->|"no"| members
  form -->|"first sign-in with an invitation password"| setpw["Set your password"]
  form -->|"Forgot password?"| forgot["Forgot password"]
  form -->|"wrong details, no access, offline"| form
  screen -->|"Close"| home
```

## Set your password (after an invite)

An invited person signs in the first time with the temporary password from their invitation email. Cognito then asks them to choose their own, so the card changes to **Set your password**: the new password twice (with Show), "At least 12 characters." and **Save and sign in**. The photo, logo and Close stay the same. Close goes back to Home; the invitation password keeps working until it expires (7 days); after that the system admin sends the invite again ([admin.md](./admin.md)).

Cognito waits only about 3 minutes, and only while the app stays open. If that time runs out, the card says so and offers **Sign in again**, which opens Sign in.

A password with a space at the start or end, or longer than 256 characters, is not accepted by Cognito: the boxes stop at 256, and a refusal on Set your password and Forgot password says "This password was not accepted." (never "Use at least 12 characters" when length was not the cause). Change password already did this (2026-12-20).

```mermaid
flowchart LR
  signin["Sign in with the invitation password"] -->|"Cognito: choose a new password"| setpw["Set your password"]
  setpw -->|"Save and sign in"| crules["Community rules (first sign-in)"]
  crules -->|"I agree"| members["Members' area"]
  setpw -->|"too short or not the same"| setpw
  setpw -->|"time ran out"| timeup["Card: Sign in again"]
  timeup --> signin
  setpw -->|"Close"| home["Home"]
```

Built: the screen (`src/app/set-password.tsx`, `src/features/sign-in/set-password-form.tsx`, sharing the photo layout in `sign-in-screen.tsx`) and its Cognito step (`setNewPasswordWithCognito` in `src/lib/auth/cognito.ts`). Sign in opens it when Cognito asks for a new password (2026-12-15). After saving, the app asks our API for the profile, like Sign in. If our API gives no session, the password is still saved, so the screen says so and returns to Sign in. Design: the "Set your password" artboards on the app UI canvas, page 2 (Visitor).

## Community rules (before the members' area)

Every member (owners, trainers and the system admin) agrees to the 6 community rules once before the members' area opens: after Sign in, or after Set your password on the first sign-in. Our server says whether rules are still to accept (`rulesToAccept` in `GET /me`), and asks everyone again when the rules change ([decision 0076](./decisions/0076-community-rules.md), rule R23).

The screen is a plain page in the app's colours, light or dark: the crest and **Sign out** at the top (it asks first, as in Settings), the title **Community rules**, the 6 numbered rules, "By tapping I agree, you accept these rules." and the wide **I agree** button, all in one scroll. There is no Back and no Close: only I agree or Sign out leave it, and Android's Back closes the app. With large text the page scrolls and I agree comes after rule 6. A screen reader hears the title as a heading and each rule with its number.

I agree shows a spinner and ignores more taps while our server keeps the agreement (`POST /me/community-rules`). Then the members' area opens at once. If it does not go through, the reason shows above the button and the screen stays: no connection, our server busy, the sign-in ended, or "Update the app to see the new rules." when our server has newer rules than this app. Design: design A, button at the end, on the app UI canvas page "Community rules".

```mermaid
flowchart LR
  signin["Sign in or Set your password"] --> me{"GET /me: rules to accept?"}
  me -->|"no"| members["Members' area"]
  me -->|"yes"| rules["Community rules"]
  rules -->|"I agree: POST /me/community-rules"| members
  rules -->|"no connection, server busy, sign-in ended"| rules
  rules -->|"409: GET /me again"| me
  members -->|"403 community_rules_not_agreed: GET /me again"| me
  rules -->|"Sign out (asks first)"| home["Public Home"]
```

Built 2026-12-16: the screen (`src/features/community-rules/community-rules-screen.tsx`, shown by `src/app/members/_layout.tsx`), the rules' version (`community-rules.ts`), and agreeing (`agreeToCommunityRules` in `src/lib/auth/index.ts`).

If our server ever refuses a comment, a race or a horse because the rules are not agreed (403 `community_rules_not_agreed`, for example after the rules changed while the app was open), the app asks `GET /me` again and the same screen shows (built 2026-12-18, issue #318, `src/lib/api/rules-refusal.ts`).

## Forgot password

Two steps on the same photo and card as Sign in:

1. **Reset your password:** the email, then **Send code**. Cognito emails a 6-digit code. "Back to sign in" returns to Sign in.
2. **Check your email:** the code (the iPhone can fill it in from the email), the new password twice, "At least 12 characters." and **Save and sign in**. The person is then signed in with the new password on this phone, and signed out on their other phones ([decision 0090](./decisions/0090-change-password-in-the-app.md)). **Send a new code** sends another one; only the newest works.

**The 60-second wait (2026-12-16):** after **Send code** and after every **Send a new code**, the link says "Resend in 0:59", counts down, and cannot be tapped until 0:00; then it says **Send a new code** again. Cognito's "too many tries" answer starts the wait too, so taps do not keep asking only to be refused. The wait counts real time from the moment the code was sent, so time outside the app counts too. While a code is being sent the link shows a small spinner and Save is dimmed; while saving, the link is dimmed. Every Cognito call on the screen runs one at a time, so a double tap never sends two codes. VoiceOver and TalkBack hear "Send a new code, dimmed" with "Seconds to wait: 42" as its value, and "You can send a new code now." once when it is ready, never every second. The wait is for people; Cognito's own limit on codes for one account is the real protection, and closing the app starts the wait from zero, which is fine. Checked by `.maestro/forgot-password.yaml` (no account needed). Design: option A on the app UI canvas, page "Send a new code: 60-second wait (16 Dec)".

The screen says "If name@example.com has an account, a 6-digit code is on its way" for every email, because our Cognito setup never tells whether an email is a member (aws-setup.md, "Prevent user existence errors"). A person whose invite is not accepted yet gets no code: they sign in with the invitation password instead.

```mermaid
flowchart LR
  signin["Sign in: tap Forgot password?"] --> email["Reset your password: email, Send code"]
  email -->|"Cognito emails a code"| code["Check your email: code, new password twice"]
  code -->|"Save and sign in"| members["Members' area"]
  code -->|"wrong or expired code, too short, not the same"| code
  code -->|"Send a new code, after the 60-second wait"| code
  email -->|"Back to sign in"| signin
  email -->|"Close"| home["Home"]
```

Built: the screen (`src/app/forgot-password.tsx`, `src/features/sign-in/forgot-password-form.tsx`, `use-forgot-password.ts`; the link and its wait in `resend-link.tsx` and `resend-wait.ts`; the two new-password boxes are shared with Set your password in `new-password-fields.tsx`) and its Cognito steps (`src/lib/auth/cognito-reset.ts`). Sign in's "Forgot password?" opens it (2026-12-15). After saving, the app asks our API for the profile, like Sign in; if that fails, the password is still changed, so the screen says so and returns to Sign in. Design: the "Forgot password" artboards on the app UI canvas, page 2 (Visitor).

The full flow (check, send, store the pass, ask our API for the profile, open the signed-in area; Cognito since 2026-12-15) is in [data-flow.md](./data-flow.md), diagram 3. Update both diagrams when this screen changes.

## Why it works this way

- **A real photo, not a blank form:** the app's rule is real photos in every section. Using the latest win keeps the screen fresh and true, with no one having to pick a photo.
- **Full screen instead of a sheet:** a full photo makes the screen feel like Al Leith Racing rather than a generic form. The cost: people can no longer swipe it down, so Close must always be visible (it is).
- **A solid card for the form:** writing on see-through glass is hard to read, so the boxes sit on a solid card ([decision 0009](./decisions/0009-liquid-glass.md)).
- The Show/Hide word lets people check what they typed on a small keyboard, which prevents sign-in mistakes.

## Parts and where they live

| Part | File | Job |
|---|---|---|
| The route | `src/app/sign-in.tsx` | Shows the screen and closes it. Nothing else. How it opens (full screen, slides up) is set in `src/app/_layout.tsx`. |
| The layout | `src/features/sign-in/sign-in-screen.tsx` | Photo, logo, Close, heading and the card; the white clock while Sign in shows |
| The photo and its line | `src/features/sign-in/sign-in-photo.tsx` | Picks the photo and description of the latest win that has a photo (`latestPhotoWin`: a win can be added before its photo) from the public content (what our server sent, else the copy inside the app), adds the dark fade, and writes "horse · place · date" |
| Set your password | `src/app/set-password.tsx`, `src/features/sign-in/set-password-form.tsx` | The new password twice, the length rule, Save and sign in, and the "time ran out" card |
| Community rules | `src/features/community-rules/community-rules-screen.tsx`, `community-rules.ts`; shown by `src/app/members/_layout.tsx` | The 6 rules, I agree and Sign out, before the members' area; the rules' version sent to our server |
| The form | `src/features/sign-in/sign-in-form.tsx` | The two boxes, "Forgot password?", the button and the keyboard behaviour |
| The logo tile | `src/features/home/brand-mark.tsx` | Shared with the welcome screen |
| The two boxes and the button | `src/components/ui/text-field.tsx`, `button.tsx` | See [shared-pieces.md](./shared-pieces.md) |
| Every word | `src/messages/en.json`, `ar.json` (`signIn.*`) | See [translations.md](./translations.md) |
| Colours, gaps, text sizes | `src/constants/tokens.json` | See [design-system.md](./design-system.md) |
| Sign-in to Cognito | `src/lib/auth/cognito.ts`, `cognito-reset.ts`, `cognito-password.ts` | Signs in to Cognito without sending the password, says when an invited person must choose a new password, resets a forgotten one, changes the password of a signed-in member (`changePassword`, used by the Change password screen since 2026-12-19: [decision 0090](./decisions/0090-change-password-in-the-app.md)), keeps the pass in secure storage, renews it, gives it to our API, and signs out ([decision 0057](./decisions/0057-cognito-sign-in-library.md)). |
| Sign in, sign out, staying signed in | `src/lib/auth/index.ts`, `profile.ts`, `src/lib/api/client.ts` | After Cognito, asks our API `GET /me` for the profile and starts the session from it; ends it and signs out of Cognito when there is no access |

## Looks right for everyone

- The photo has a description for screen readers (from the win's data). Screen readers read the heading as a heading, each box's label, and the Show / Hide control as "Show password" / "Hide password".
- The card uses the light or dark theme's own colours. The photo part looks the same in both, because it is a photo.
- Every box and button is at least 48 points tall (the minimum for a thumb is 44).
- Logo, Close and words stay clear of the notch, camera hole and home bar on every phone.

## What was checked, and what was not

- **Checked (2026-11-07):** `npm run check` passes. On the iPhone 18 Pro simulator, in English and light mode: the screen opens full screen with a white clock, the photo fills it, typing works, Show/Hide works, and Close returns to Home. The Maestro flow `.maestro/sign-in.yaml` passes.
- **Checked (2026-12-15, iPhone 17 Pro Max simulator, English, light):** `npm run check` passes. Forgot password? opens Reset your password and Back to sign in returns; a wrong email or password shows "The email or password is not right" from Cognito (Maestro `.maestro/sign-in.yaml`, up to the real sign-in, which needs a real account's email and password).
- **Not checked yet:** dark mode, Arabic, larger text, the keyboard on the smallest phone, Android. These are part of the full device check before a release.

## Not built yet (on purpose)

"Create account" (the system admin invites every account), and sign in with Apple or Google.
