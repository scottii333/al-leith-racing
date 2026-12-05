# 0040 — Menus show icons only; trainers get a + in the middle

**State:** Accepted (owner approved, 2026-11-14); the owners' menu is updated by [0045](./0045-owner-trainers-tab.md)   **Date:** 2026-11-14

**In plain words:** both bottom menus (the public one and the members' one) now show only icons, no words under them. Screen readers still say each name ("Updates", "Races"…). A trainer's menu has five items: Updates, Races, a **+**, Horses and Account. The **+** opens New update and never stays chosen. Owners and the system admin keep four items (since [0045](./0045-owner-trainers-tab.md), five: Trainers in the middle). This updates parts of [0014](./0014-bottom-navigation.md) (words under icons, no centre button, phone icons only); the rest of 0014 stands.

## What we decided
- **Icons only** on iPhone and Android: each tab's word is hidden (`NativeTabs.Trigger.Label hidden`) and given to screen readers instead (`accessibilityLabel`). Android uses `labelVisibilityMode="unlabeled"`, so the icon sits in the middle of the bar instead of above an empty line.
- **The trainer's +** is a real tab of the phone's own bar (`src/app/members/new-update.tsx`), marked `disabled`. "Disabled" here means the phone does not switch to it: a tap is reported to the app, which opens New update over the tab the trainer was on (`src/features/new-post/new-update-href.ts`). From Races it opens over Updates, because Races has no page stack of its own. The tab is `hidden` for owners and the admin (`postsUpdates` in `src/lib/session.ts`).
- **The New update button in the Updates header is removed**: the + replaces it.
- **Icon colours on both phones:** unchosen icons are grey (new token `tab-idle`), the chosen one navy (`primary`), set with `iconColor` in `src/hooks/use-tab-bar-colors.ts`. Before this, iPhone drew unchosen icons near-black.
- **Changed 2026-12-05 (owner's choice, after an example from another app):** every icon is now navy, the website's blue, and the grey `tab-idle` token is removed. The chosen tab also switches to the **filled** version of its icon, so it stands out by shape, not only by the pill (Apple's Human Interface Guidelines and Google's Material 3 navigation bar both do this). The device check then showed that iPhone's iOS 26 glass bar ignores our colour for tabs that are not chosen and draws them black, so on iPhone only the chosen tab and the + are navy.
- **The + stays in the middle, not `prominent`.** iOS 27 can draw one tab as "prominent", but Apple then moves it to its own button at the end of the bar. The owner approved the + in the middle, so it is a normal tab in the row on every phone.
- **Android Horses icon:** Google's Material icons have no horse, so Android uses our own horse head (`src/assets/icons/horse-tab*.png`, drawn from the approved canvas icon). It is white on clear, so the bar tints it navy like the other icons. Since 2026-12-05 Android's other icons are pictures too, drawn from Google's Material Symbols font (outline and filled) by `scripts/make-tab-icons.py`: an icon font cannot show a filled icon for the chosen tab here, and pictures spare the bar loading a font at start-up. iPhone keeps Apple's `figure.equestrian.sports`.

## What the phone's own bar allows for the +
- **Its own colour, yes (since 2026-12-05).** The + is never "chosen", so as a normal icon iPhone drew it black. Now iPhone shows a ready-coloured picture (a navy circle with a white plus, beige in dark mode) with `renderingMode="original"`, which the bar keeps as it is. Android tints the filled `add_box` square navy itself. This is the canvas's navy +.
- **A bigger item, no.** The system bar draws every item the same size.
- **A tab press can open a page:** yes, through the `disabled` tab and its `tabPress` message, as above.
- **Android keeps tinting.** Android also honours `renderingMode="original"`, so the + passes it on iPhone only; on Android a white picture would stay white.

## Pros (what we gain)
- A calmer bar with more room for the page, matching the approved canvas.
- Posting is one tap from anywhere for a trainer, in the thumb's reach.
- Still the real Liquid Glass and Material bars, with the system's accessibility.

## Cons and risks (what it costs)
- Icons without words are harder for first-time users. Screen readers still read every name.
- The + is the canvas's navy colour but the same size as the other icons (see above).
- On iPhone the tabs that are not chosen are black, not navy, because iOS 26's glass bar decides that colour.
- Android's icons and the iPhone + are pictures, not font icons: a new icon means running `scripts/make-tab-icons.py` again (it needs Python with the Pillow package). The horse must be redrawn by hand.

## Other options we turned down, and why
- **A bar we draw ourselves with a big navy +:** the owner said not to build one; it would lose the real glass ([0014](./0014-bottom-navigation.md)).
- **A + on top of the system bar (floating button):** it would cover the bar and break on rotation, larger text and Arabic.
- **Keep the header button too:** two ways to do one thing.
- **A horse icon from another icon set:** needs a new package; the owner allowed only a custom picture.

## Reconsider when
Expo Router lets a single tab keep its own colour, or the owner wants words back under the icons.
