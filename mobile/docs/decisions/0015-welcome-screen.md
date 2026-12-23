# 0015 — Welcome screen with the website's three photos

**State:** Accepted (owner asked for it with a reference picture)   **Date:** 2026-11-05

**Update 2026-12-23:** The wide versions of the photos were removed on 2026-12-20 with the tablet code (phones only, [0082](./0082-phones-only.md)).

**In plain words:** after the app opens, the first screen is a full-screen photo with a headline and one button, like the example the owner showed. The photos and words are the same three as the website's front page and they change by themselves.

## What we decided
- A **welcome screen** at the address `/`, with no bottom bar. Its button opens the Home tab, now at `/home`.
- Three photos copied from the website (`client/public/images/hero`), made smaller (about 100 to 330 KB each) and bundled inside the app. A tall and a wide version of each.
- Same words as the website (`client/messages`), in English and Arabic. Nothing new is invented, as the project rule says.
- Photos change every 4.5 seconds with a fade and a very slow zoom, as the website does. This stops when "Reduce Motion" or a screen reader is on.
- The button follows the Liquid Glass rule (decision 0009): on an iPhone with iOS 26 or newer it is **real Liquid Glass** with white words. On Android and older iPhones, or when "Reduce Transparency" is on, it is a **solid white button with dark blue words**, not dark blue, because dark blue would be hard to see on the dark fade over the photo. It has an arrow that follows the reading direction (right in English, left in Arabic): Apple's SF Symbol on iPhone, Google's Material icon on Android. The colours are in `tokens.json`.
- The stable's logo is at the top on a light tile (it has black parts that would vanish on a dark photo), the same trick the website uses. The tile follows the same glass rule as the button. The English description of the logo is the website's; the Arabic one was written for the app and should be checked by the owner.
- Images are shown with `expo-image`, the glass with `expo-glass-effect` and the arrow with `expo-symbols`. All three were already installed, so there is no new package. The fade over the photo uses the style the phone offers natively.

## Pros
- First impression is a real photo of the team, not a blank page.
- The same story as the website, so the two feel like one brand.
- Works without internet because the photos are inside the app.
- Respects people who need less motion.

## Cons and risks
- The app is about 1.3 MB bigger. Fine for three photos; many more should come from our server instead.
- Every time the app opens, people see this screen before the tabs. If that becomes tiring, we can show it only the first time, or skip it for signed-in people (needs the sign-in work first).
- The trainer photo is almost square, so on a tall phone it is cropped at the sides.
- The photo and words are fixed in the app. Changing them needs an app update until we move them to the server.

## Other options we turned down
- **Make this the Home tab itself:** keeps the bar visible, but the owner's example has no bar and one clear button.
- **Photos loaded from the website:** always up to date, but blank without internet and the website would have to serve app images.
- **A video:** more striking, but heavier and harder for people who need less motion.

## Reconsider when
The real Home feed is designed, or the photos should be managed by the team from the admin.
