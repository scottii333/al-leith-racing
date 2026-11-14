# 0040 — Menus show icons only; trainers get a + in the middle

**State:** Accepted (owner approved, 2026-11-14)   **Date:** 2026-11-14

**In plain words:** both bottom menus (the public one and the members' one) now show only icons, no words under them. Screen readers still say each name ("Updates", "Races"…). A trainer's menu has five items: Updates, Races, a **+**, Horses and Account. The **+** opens New update and never stays chosen. Owners and the system admin keep four items. This updates parts of [0014](./0014-bottom-navigation.md) (words under icons, no centre button, phone icons only); the rest of 0014 stands.

## What we decided
- **Icons only** on iPhone and Android: each tab's word is hidden (`NativeTabs.Trigger.Label hidden`) and given to screen readers instead (`accessibilityLabel`). Android uses `labelVisibilityMode="unlabeled"`, so the icon sits in the middle of the bar instead of above an empty line.
- **The trainer's +** is a real tab of the phone's own bar (`src/app/members/new-update.tsx`), marked `disabled`. "Disabled" here means the phone does not switch to it: a tap is reported to the app, which opens New update over the tab the trainer was on (`src/features/new-post/new-update-href.ts`). From Races it opens over Updates, because Races has no page stack of its own. The tab is `hidden` for owners and the admin (`postsUpdates` in `src/lib/session.ts`).
- **The New update button in the Updates header is removed**: the + replaces it.
- **Icon colours on both phones:** unchosen icons are grey (new token `tab-idle`), the chosen one navy (`primary`), set with `iconColor` in `src/hooks/use-tab-bar-colors.ts`. Before this, iPhone drew unchosen icons near-black.
- **The + is `prominent`** (an Expo Router option for iOS 27 and later, not an unstable one). On iOS 27 the system draws it on its own Liquid Glass surface, apart from the other items, and keeps it visible if the bar ever shrinks; Apple decides where and how big. On iOS 26 and Android it is a normal item in the middle of the row. Only one tab can be prominent, and a hidden tab never is, so owners are not affected.
- **Android Horses icon:** Google's Material icons have no horse, so Android uses our own horse head (`src/assets/icons/horse-tab*.png`, drawn from the approved canvas icon). It is white on clear, so the bar tints it grey or navy like the other icons. iPhone keeps Apple's `figure.equestrian.sports`.

## What the phone's own bar does not allow (so the + is not the canvas's navy button)
- **No different-looking item.** The system bar draws every item the same size and in the same colours: grey when not chosen, navy when chosen. A tab cannot have its own colour or a bigger icon. Since the + is never "chosen", it is grey. To make it stand out we use the filled icons `plus.circle.fill` (iPhone) and `add_box` (Android), a filled circle and a filled rounded square.
- **A tab press can open a page:** yes, through the `disabled` tab and its `tabPress` message, as above.
- **iPhone with iOS 27:** the + is "prominent" (its own glass surface), which is the closest the system bar gets to the canvas's separate button. Its colour still follows the bar's colours.
- **Later:** the Expo documentation (November 2026) describes Android icons that keep their own colours (`renderingMode="original"`). The Expo Router version we have does not pass it to Android yet. When it does, Android's + could become a navy square without a bar of our own.

## Pros (what we gain)
- A calmer bar with more room for the page, matching the approved canvas.
- Posting is one tap from anywhere for a trainer, in the thumb's reach.
- Still the real Liquid Glass and Material bars, with the system's accessibility.

## Cons and risks (what it costs)
- Icons without words are harder for first-time users. Screen readers still read every name.
- The + is not the navy circle or square from the canvas (see above).
- The Android horse is a picture, not a font icon, so it must be redrawn if the icon style changes.

## Other options we turned down, and why
- **A bar we draw ourselves with a big navy +:** the owner said not to build one; it would lose the real glass ([0014](./0014-bottom-navigation.md)).
- **A + on top of the system bar (floating button):** it would cover the bar and break on rotation, larger text and Arabic.
- **Keep the header button too:** two ways to do one thing.
- **A horse icon from another icon set:** needs a new package; the owner allowed only a custom picture.

## Reconsider when
Expo Router lets a single tab keep its own colour, or the owner wants words back under the icons.
