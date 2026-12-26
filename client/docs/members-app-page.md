# The app page (app.al-leithracing.com)

[← back to the guide](./README.md)

## What it is

A one-screen page that introduces the Al Leith Racing members app, the phone app for the stable's trainers and owners. It lives at its own address, **app.al-leithracing.com**, in English (`/en`) and Arabic (`/ar`). It works like the page Midline Investment has for its staff app (erp.midline-investment.com): the app's name, the App Store and Google Play badges marked "Coming soon", and the rule that accounts are by invitation only.

Beside the words, three phones turn in 3D inside a racecourse rail, with a red-and-white winning post. They show sample Updates, Races and Wins screens drawn from the real app. Visitors can drag them, or press **Updates**, **Races** or **Wins** to bring a screen to the front.

The page has only what a visitor needs: the name, one line about who the app is for, the store badges and the invitation rule. A short line under the logo, a label above the heading and a "drag to turn" hint were removed on 23 November 2026 at the owner's request.

## The starting gate

The page opens behind the website's own starting gate: the logo and the name on two navy panels that slide apart (see [loading-screen.md](./loading-screen.md)). As on the website, it plays on the first visit of a session, not on a refresh. Around a theme switch the gate closes, light or dark changes behind it, then it opens. The logo and the language link close the gate first, then go (the logo to the website, which opens behind its own gate). Opening a link in a new tab with Cmd or Ctrl stays normal. With less motion it fades instead of sliding.

## Light and dark

The page opens in light mode for every new visitor, like the website, whatever the device is set to (owner's choice, 23 November 2026). The sun/moon button at the top switches to dark, and the choice is remembered on that device. Everything changes together: the page, the screens inside the phones (in the app's own light and dark colours), the haze behind the phones, the rail and the ground.

## How the phones are made to look real

The phones are modelled on the **iPhone 18 Pro**, from Apple's specifications (https://support.apple.com/en-us/148590): 71.9 × 150.0 × 8.75 mm with a 6.3-inch screen of 1206 × 2622 pixels. Each screen is drawn at exactly that sharpness, so the words stay sharp on Retina screens. The phones have the iPhone 18 Pro's narrower Dynamic Island, a thin black glass border around the screen, the Action button and volume buttons on the left, and the side button and Camera Control on the right (button positions are approximate). The frame is **Burgundy**, one of the iPhone 18 Pro's four colours (Black, Silver, Glacier, Burgundy) and the closest to the Al Leith red; it is one line to change in `PhoneCarousel3D.tsx`. The camera sits close and almost straight in front of the middle phone, and the phones behind are only lightly hazed, to show depth.

## The menu inside the phones

The bottom menu on each phone is drawn the way the app shows it on an iPhone with iOS 26: a floating **Liquid Glass** capsule (see `mobile/docs/decisions/0009-liquid-glass.md`). What is behind it is blurred, it is lit from the top, it has a bright edge and a soft shadow, and the chosen item sits on a lighter pill. Like the app, it shows icons only, in the owner's order: Updates, Races, Trainers, Horses, Account.

**Icons.** The app uses Apple's icons (SF Symbols) on iPhone, and Apple allows those only on Apple devices, not on websites. The phones therefore use the closest icons from `lucide-react`, which the website already has: a play square (Updates), a calendar (Races), two people (Trainers) and a person in a circle (Account). Horses uses the app's own horse head (`public/images/app/horse-tab.png`, the same picture as the app's Android menu). The glass is only inside the phones; the website's own buttons stay plain.

There is **no sign-in on this page**. Signing in on the web needs our AWS server first (see `mobile/docs/decisions/0035-aws-only.md`).

## How the address works

```mermaid
flowchart LR
  V[Visitor opens app.al-leithracing.com] --> P{src/proxy.ts}
  P -- "/" --> L[Sent to /en or /ar, by the browser's language]
  P -- "/en or /ar" --> A[Shows the app page]
  P -- "any other address" --> W[Sent to the same address on al-leithracing.com]
```

- The page is part of the website project, so it shares the website's fonts, colours, words files and Vercel hosting. Inside the project it sits at `/members-app/en` and `/members-app/ar`; the proxy shows it at `app.al-leithracing.com/en` and `/ar`.
- On the website's own address (and on Vercel previews) it can still be opened at `/members-app/en`. That is how a change is checked before it goes live. Search engines are told the page's real address is `app.al-leithracing.com/en`, so the two never compete.
- `app.localhost` (on this computer) behaves exactly like the real app address, so the tests check the real rules.

## Where the parts are

| Part | File |
|---|---|
| The address rules | `src/proxy.ts` (the `appSite` part) and `src/lib/app-site.ts` (the address itself) |
| The page's own frame (no website header, footer, WhatsApp button or cookie notice; opens light, dark by the button) | `src/app/members-app/[locale]/layout.tsx` |
| The page: its title, description, search engine links and structured data | `src/app/members-app/[locale]/page.tsx` |
| The words, links and store badges | `src/components/members-app/AppHero.tsx` |
| The phones and the Updates / Races / Wins buttons | `src/components/members-app/PhoneStage.tsx` |
| The 3D scene (phones, rail, winning post) | `src/components/members-app/PhoneCarousel3D.tsx` |
| Drawing the screens inside the phones, their light and dark colours and the glass menu | `src/components/members-app/draw-screens.ts` |
| The sun/moon button (plays the gate around the switch) | `src/components/members-app/AppThemeToggle.tsx` |
| The logo and language links (close the gate, then go) | `src/components/members-app/AppGateLink.tsx` |
| The facts on the screens | `src/lib/phone-screens.ts` |
| Every word, in English and Arabic | `membersApp` in `messages/en.json` and `messages/ar.json` |
| The checks | `tests/e2e/members-app.spec.ts`, `tests/e2e/members-app.mobile.spec.ts` |

## Where the facts on the phones come from

Nothing on the phones is made up. `src/lib/phone-screens.ts` takes everything from the website's own data:

- **Updates:** the first four trainers with a portrait (`src/lib/team.ts`), and the newest win whose trainer has a portrait, with that trainer's name and role (`src/lib/achievements.ts`). Today's date is the visitor's own.
- **Races:** the next three race days from the race calendar (`src/lib/race-calendar.ts`), each with its feature race. Like the Calendar page, the page is rebuilt once a day, so a race day drops off after it is run.
- **Wins:** the newest Group 1 win as the big card, then the two newest other wins.

So when a win, trainer or race day is added to the website, the phones update too. The screens use the app's own dark colours (from `mobile/src/constants/tokens.json`), because they are pictures of the app, not of the website.

## The 3D (decision, 23 November 2026)

**Chosen:** `three` (three.js, version 0.187) with `@react-three/fiber` (version 9.8), approved by the owner on 23 November 2026.

- **three.js** is the most widely used 3D library on the web. It draws the phones, the light on them, the rail and the shadows.
- **React Three Fiber** lets that 3D scene be written as a React component like the rest of the website, and cleans it up when the visitor leaves.

**Pros**

- Real 3D: light, depth and shadows that follow the mouse or a finger, which a flat picture cannot do.
- Both are maintained by large teams and updated often.
- The screens are drawn from live data, so the phones never go out of date.

**Cons, and how we handle them**

- **Size:** about 245 KB (compressed) of extra code, measured in the November 2026 build. It downloads only on this page, only in the browser, and only after the words and buttons have appeared. The website's other pages are not affected.
- **Battery and slow phones:** the scene stops drawing when it is scrolled out of view, and draws at most at twice the screen's sharpness.
- **No 3D support:** on a device without 3D graphics (WebGL), the same three screens show as flat pictures.
- **Less motion:** when the visitor's device asks for less motion, the phones do not turn on their own, float or follow the mouse. A button press changes the screen straight away.

**Not chosen:** Spline (an online 3D design tool). It is quicker to design with, but it adds about 500 KB or more and depends on another company's service.

## What the owner needs to do once

The page is ready, but the address has to be connected before anyone can open it:

1. **Vercel:** in the website's project, open *Settings → Domains* and add `app.al-leithracing.com`.
2. **Domain registrar** (where al-leithracing.com was bought): add the record Vercel shows. It is usually a `CNAME` record named `app`, pointing to `cname.vercel-dns.com`.
3. Wait for Vercel to show the address as valid (from a few minutes to a few hours). The page then opens at https://app.al-leithracing.com.

## Not here yet

- **The app's support page.** The website's Privacy Policy and Terms have covered the app since 20 December 2026 ([legal-pages.md](./legal-pages.md)), and members can ask for their account to be deleted on the website ([delete-account-page.md](./delete-account-page.md)).
- **Real store links.** The badges say "Coming soon" and are not links. When the app is in the stores, they become links to its App Store and Google Play pages.
- **Search engine page list for the app address.** The website's `sitemap.xml` lists only the website. The app page is one page, so search engines find it through links and its structured data.
