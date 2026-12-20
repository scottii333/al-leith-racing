# 0084 — Ask once, after the first password sign-in, whether to open the app with Face ID or a fingerprint

**State:** Accepted (owner's choice, 2026-12-19: ask only once; plan approved the same day)   **Date:** 2026-12-19

**In plain words:** today a person can only turn on Face ID or fingerprint unlock by finding the switch in Settings, so almost nobody does. After a password sign-in, the app asks one short question: "Use Face ID next time?" with **Not now** and **Turn on**. It asks one time for each person on each phone. After that, only Settings changes it. On Android the words are "fingerprint or face". This builds on [0013](./0013-sign-in-and-biometrics.md); the unlock itself does not change.

## What we decided

- **When it asks:** right after a password sign-in (Sign in, Set your password, or Forgot password), once the members' area opens. If the person must first agree to the community rules ([0076](./0076-community-rules.md)), the question comes after "I agree", over Updates.
- **When it does not ask:** when the unlock is already on, when this phone has no Face ID or fingerprint set up (the answer could only be "it does not work"), when this person was asked before on this phone, and when the app only brings the saved pass back (opening the app, coming back from the background). It never shows over the unlock screen.
- **Once only:** the app writes down that this person was asked **when the question shows**, not when they answer. Pressing Not now, closing the question, or closing the app midway all count as an answer. Later the person can turn it on in Settings. Signing out does not make the question come back.
- **Whose answer:** the note belongs to the person's profile id, kept on the phone like the unlock's own owner ([0013](./0013-sign-in-and-biometrics.md)). Someone else who signs in on the same phone is asked once for themselves.
- **Turn on:** does exactly what the Settings switch does: the phone asks for one face or fingerprint scan, and only after it works is the unlock on. A cancelled scan leaves it off and does not ask again.
- **The question itself:** our own small dialog in the middle of the screen (`ConfirmDialog`), as drawn on the canvas: one title, no extra text, and two pill buttons, **Not now** on the left and **Turn on** on the right. It is real Liquid Glass on iOS 26 or newer and a solid card elsewhere, or when Reduce Transparency is on ([0009](./0009-liquid-glass.md)). With very large text the two answers sit one above the other. A tap outside the card does nothing; Android's Back counts as Not now.
- **Why not the phone's own alert:** on the owner's iPhone (iOS 27.2.1) the system alert for a title with no message grew to the full height of the screen. It was normal on the iOS 26.5 and 27.0 simulators, so the system draws it differently from one version to the next and we cannot control it. Android's Material 3 look for this dialog is built with the Android work.

## Words (both languages, in `src/messages`)

| | iPhone | Android |
|---|---|---|
| Title | Use Face ID next time? | Use fingerprint or face next time? |
| Buttons | Not now · Turn on | Not now · Turn on |

## Pros

- More people open the app with a touch or a glance, and type fewer passwords.
- Asking in the moment is when the person has just typed the password and knows the cost.
- No new package and no change to how the unlock keeps people safe.

## Cons and risks

- One more question in the first minute of a first sign-in. It is a single tap and never comes back.
- A person who taps Not now by mistake must find the Settings switch. The Settings switch stays, so nothing is lost.
- The note that someone was asked lives only on the phone. A new phone, or deleting the app, asks again once. That is acceptable: it is a new phone.
- Security: the question changes no permission by itself. Turning on needs a real scan, the unlock stays tied to one person, and signing in as someone else still turns it off. The change is reviewed with `/security-review` before it is merged.

## Other options we turned down

- **Ask at every sign-in until the person says yes:** annoying, and teaches people to tap away.
- **Ask a second time after some days:** more code, more states, and the owner chose once only.
- **Turn it on by default:** a lock the person did not choose can lock them out of their own app. It must be a choice.
- **A short message line in the phone's own alert, to stop it growing:** not proven on iOS 27.2, and the canvas has no extra text.

## Reconsider when

Many people say Not now and later ask for it in Settings, or the owner wants a second reminder.

## Update 2026-12-20
On iOS 26 or newer the two pill buttons are Liquid Glass too, so the card and its buttons read as one piece (the owner's choice, after seeing both in a preview). Elsewhere, and with Reduce Transparency on, they stay the solid `tint` pills. The popup cards under input boxes are not glass any more ([0103](./0103-popup-cards-match-the-input-boxes.md)); this question is.
