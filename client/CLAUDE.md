@AGENTS.md

# Al Leith Racing — Architecture & Rules

Horse racing website for Al Leith. These rules govern every feature built in this app, in priority order. When a decision trades one against another, higher-priority wins.

**Your role:** the lead roles in the root `CLAUDE.md` (read it first: its working rules apply here). Here the SEO and GEO lead, the lead web engineer and the lead UI/UX designer speak first, with security always on top.

## 1. SEO & GEO (highest priority)

- Every route is server-rendered (RSC/SSG/ISR) — never client-only render for content that must be crawlable.
- Every page exports proper `metadata` (Next.js Metadata API): unique `title`, `description`, canonical URL, Open Graph + Twitter cards, per-locale `alternates.languages` (hreflang).
- JSON-LD structured data on every content page: `SportsEvent`/`Event` for races, `Organization`/`SportsOrganization` for Al Leith, `Horse` is not a native schema.org type — model horses/jockeys as `Person`/`Thing` with descriptive props, `BreadcrumbList` for navigation.
- GEO (generative/answer-engine optimization): write content so an LLM can lift a correct, self-contained answer — lead paragraphs state the fact before the narrative, use descriptive headings that double as answers, keep a clean text-to-markup ratio, expose the same facts in structured data as in visible text (no hidden-text mismatches).
- One `h1` per page, logical heading hierarchy, descriptive link text (no "click here").
- `sitemap.xml` and `robots.txt` generated via Next.js route handlers, kept in sync with locales.
- Clean, human-readable URLs per locale; no query-string-driven content that should be a static route.

## 2. Performance

- Core Web Vitals are a hard requirement: LCP < 2.5s, CLS < 0.1, INP < 200ms on mid-tier mobile.
- Default to Server Components. A component is Client (`"use client"`) only when it needs interactivity, state, or browser APIs — justify it, don't default to it.
- Images: always `next/image` with explicit `width`/`height` or `fill` + sized container, `priority` only on the actual LCP image, modern formats served automatically.
- Fonts: `next/font` (self-hosted, zero layout shift), subset to the languages actually used (latin + arabic subsets).
- Code-split by route automatically (App Router); lazy-load below-the-fold and non-critical client components with `next/dynamic`.
- GSAP and other animation/vendor code must be dynamically imported and scoped to the components that use it — never in a global bundle.
- No unused dependencies, no duplicate icon/animation libraries, audit bundle size when adding a package.

## 3. Semantic HTML & Accessibility

- Use real semantic elements, not div soup: `header`, `nav`, `main`, `article`, `section`, `aside`, `footer`, `figure`/`figcaption`, `time` (with `dateTime`), `address`.
- WCAG 2.2 AA minimum: visible focus states, sufficient color contrast in both themes, labelled form fields, meaningful `alt` text (decorative images get `alt=""`), logical tab order.
- ARIA only fills gaps native HTML can't — never replaces a native element that already has the right semantics (e.g. use `<button>`, not `<div role="button">`).
- Respect `prefers-reduced-motion` for every GSAP/CSS animation — provide a non-animated fallback state, not just a shorter one.
- Keyboard-operable interactive components (shadcn/Base UI gives this by default — don't break it with custom overrides).

## 4. Separation of Concerns

- `src/app` — routes, layouts, metadata, and composition only. No business logic, no data transforms living in page files.
- `src/components/ui` — shadcn primitives (generated, kept close to upstream — customize via tokens, not by forking logic).
- `src/components/<domain>` — composed, feature-specific components (e.g. `components/races/RaceCard.tsx`) built from `ui` primitives.
- `src/lib` — data access, API clients, query functions. Server Components call these directly; Client Components never call external services directly.
- `src/lib/animations` — GSAP timelines/hooks, isolated from component markup so a component's JSX stays readable.
- `src/i18n` — locale config, dictionaries/message catalogs, routing config. Nothing else imports raw translation files directly.
- Design tokens (`src/app/globals.css`) — colors, spacing, type scale as CSS variables / Tailwind theme config, not hardcoded in components.
- No cross-layer imports upward (a `lib` module never imports from `components`; a `ui` primitive never imports a domain component).
- **Findability (required):** one predictable place for everything, so any part can be found, updated or upgraded in seconds. A component used by one page lives in `src/components/<page>/`; used by two or more pages it moves to `src/components/shared/` (or a domain folder such as `src/components/calendar/`). Facts and their types live in `src/lib/` next to the data they describe (never in a component file). Every word lives in `messages/{en,ar}.json`. Photos live in `public/images/<purpose>/` (`hero/`, `wins/`, `stable/`, `team/`, `leith-jumping/`) with lower-case, hyphenated names that say what the photo shows. `client/docs/README.md` keeps the folder map and the "Common updates — what to edit" table current — update it in the same change when a file moves or a new kind of content appears.

## 5. UI/UX — intentional, not generic

- Brand palette ("old money", navy-led) — defined as tokens in `src/app/globals.css`, never as raw hex in components: page `background` = warm off-white (`beige-50`, "old money white" — not stark `#ffffff`), `primary` = deep navy (`navy-700`, dominant color — chrome, headers, primary actions), `secondary` = olive (`olive-500`, supporting accent), `accent`/`destructive` = deep burgundy-red (`red-600`, sparing use — CTAs, highlights, alerts), `card`/`popover` surfaces are true white so panels still read as surfaces against the off-white page, body text = `navy-900` (near-black ink, not pure black). Full 50–900/400 scales exist for navy/olive/red/beige for when a tint/shade is needed — reach for the semantic token (`bg-primary`, `text-muted-foreground`) first, the raw scale (`bg-navy-200`) only when no semantic token fits. Dark mode re-maps the same semantics (navy page, beige ink) rather than just inverting values.
- Typography — modern "old money": display/headings (`h1`–`h6`) default to `font-serif` (Fraunces, a warm high-contrast editorial serif — set globally in `globals.css`, no per-component class needed), body/UI text stays on `font-sans` (Geist Sans, already wired — clean and highly legible at small sizes, not overused like Inter), and `font-mono` (Geist Mono) is reserved for race-specific data where alignment matters (times, odds, distances, dates). Avoid Playfair Display / generic "luxury template" serifs — Fraunces reads distinctive rather than templated. Body copy uses a generous `line-height` (set to 1.65 on `body`) for long-form readability (race reports, bios); large display type uses tight tracking (`-0.015em`, set on headings) instead. Prefer Fraunces italic over bold for refined emphasis (pull-quotes, eyebrow labels) — reads considered, not shouty.
- No default shadcn look-and-feel shipped as-is: every primitive is themed to Al Leith's brand (racing-specific palette, type, motion) before it ships.
- No stock "SaaS landing page" layout patterns copy-pasted — design decisions should read as made for a racing/equestrian brand, not a generic template.
- Motion is purposeful (reinforces hierarchy, guides attention on scroll — race results, countdowns, hero imagery) — never decorative animation for its own sake.
- Dark/light theme both designed intentionally, not just inverted colors. Switching is user-controlled via `next-themes` (`ThemeProvider` in `src/components/providers`, toggled by `ThemeToggle` in the header) — `attribute="class"` driving the `.dark` selector in `globals.css`, `enableSystem={false}` so the ivory-sand light theme stays the default for first-time visitors rather than following OS preference, persisted thereafter via `localStorage`.
- Every interactive element (button, link, nav item, toggle, Select/Sheet/Dialog trigger) gets a smooth CSS transition on its state changes — `transition-colors` for hover/focus/active color changes, `transition-[transform,opacity]` for open/close overlays (Base UI's `data-[starting-style]`/`data-[ending-style]` attributes, not instant show/hide). No abrupt, untransitioned state changes anywhere. In-page scrolling is smooth site-wide (`scroll-behavior: smooth` in `globals.css`), gated behind `@media (prefers-reduced-motion: no-preference)` per the accessibility rule above.
- A button or nav link with no real destination/functionality yet must never be a dead no-op or a broken link — it shows a "coming soon" toast instead (`sonner`, `<Toaster />` mounted in `[locale]/layout.tsx`, `toast(t("common.comingSoon"))` on click — see `SearchTrigger` for the pattern). Once the real feature/page exists, swap the toast for the actual behavior/link rather than leaving both.

## 6. Security

- No secrets, API keys, or internal endpoints in client bundles — anything sensitive stays in Server Components / Route Handlers and reads from env vars server-side only.
- Sanitize and validate all user input server-side (forms: bookings, contact, newsletter) — never trust client-side validation alone.
- Set security headers (CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Strict-Transport-Security`) via `next.config.ts` / middleware.
- Use `next/image` and an allow-listed remote pattern config — never an open image proxy.
- Any third-party script (analytics, embeds) loaded via `next/script` with the narrowest strategy that works, and reviewed before adding.
- Dependencies kept current; no abandoned/unmaintained packages for anything security-relevant (forms, auth).

## 7. Mobile-first

- Every layout is designed and built from the smallest breakpoint up — Tailwind breakpoints added only when a larger viewport genuinely needs a different layout, not by default.
- Touch targets ≥ 44x44px, no hover-only interactions for critical actions.
- Test real content (race cards, long Arabic/French strings) at mobile width before calling a component done — don't design for English-length text only.
- **Nothing overlaps or overflows at any size (required):** every page is checked at phone (~390px), tablet (768px and 1024px) and desktop (1440px) — no sideways scrolling, no text running into images or other text, the fixed header never covering a page's heading. `tests/e2e/layout.spec.ts` checks this on every page in both languages; extend it when a page is added.
- **Images are always optimised:** `next/image` with a `sizes` that matches the shown width, `placeholder="blur"`, priority only on the first big image of a page, a focus point (`objectPosition`) when a crop could cut off the horse or person, and originals kept under ~1 MB. Every section pairs its text with real photos — never a text-only section.

## 8. Animation — GSAP

- GSAP (with ScrollTrigger where needed) is the standard for scroll-driven and complex sequenced motion; CSS transitions/Tailwind for simple hover/focus states — don't reach for GSAP when CSS suffices.
- Timelines live in `src/lib/animations`, wired up via a small hook (`useGsapTimeline`-style) — components stay declarative.
- Always clean up (`gsap.context()` / `useGSAP` from `@gsap/react`) on unmount to avoid leaks across route changes in the App Router.
- Must degrade gracefully under `prefers-reduced-motion` (see Accessibility).

## 9. Components — shadcn/ui

- shadcn/ui (Base UI primitives + Tailwind) is the component foundation for every interactive UI element (dialogs, forms, dropdowns, tabs, etc.) — don't hand-roll what shadcn already covers accessibly.
- Generated components live in `src/components/ui` and are customized via the project's Tailwind theme/tokens, not by editing upstream logic unless necessary — and documented when they are.
- Forms use shadcn's form components + a schema validator (e.g. Zod) for shared client/server validation.

## 10. Multilingual (English, Arabic)

- Locales: `en` (default) and `ar` (Arabic) — implemented via `next-intl` with a `[locale]` App Router segment (`src/app/[locale]/`), config in `src/i18n/routing.ts`, message catalogs in `messages/{locale}.json`, locale negotiation/redirect via `src/proxy.ts` (Next.js 16's `proxy.ts` convention, formerly `middleware.ts`). `/` shows the English homepage and `/en` moves permanently to `/`.
- Use `@/i18n/navigation`'s `Link`/`useRouter`/`usePathname` (locale-aware) instead of `next/link`/`next/navigation` directly, so hrefs stay correctly prefixed.
- Arabic is RTL: `dir="rtl"` set on `<html>` per-locale (computed from `rtlLocales` in `routing.ts`), layouts/components built with logical CSS properties (`margin-inline-start`, not `margin-left`) so mirroring is automatic, not special-cased per component.
- Every route gets `alternates.languages` hreflang entries across both locales via `generateMetadata` in `[locale]/layout.tsx` — already wired, extend per-page metadata the same way.
- No hardcoded user-facing strings in components — all copy sourced from `messages/{locale}.json` via `getTranslations`/`useTranslations`, including alt text, aria-labels, and form error messages. The brand name "Al Leith Racing" itself stays untranslated (literal proper noun) across both locales.
- Dates, numbers, and currency formatted via `Intl` APIs per-locale, not manually string-built.
- Locale switch (`LanguageSwitcher` component, in the header) preserves the current route/content (same race page in any language), not a redirect to a localized homepage.

## 11. Testing — Playwright (required)

- Every UI change is verified with Playwright end-to-end tests before it's called done — passing `npm run build` and `npm run lint` is not enough. Run `npm run test:e2e` (headless) or `npm run test:e2e:ui` (interactive); config is `playwright.config.ts`, specs live in `tests/e2e/`.
- New features ship with specs in the same change: a new section, component, or interaction gets tests for its behavior (what the user can see and do), not its implementation. Changed behavior updates the existing spec.
- The suite builds the production app and serves it on port 3100 (`webServer` in the config), so it never collides with `next dev` on 3000.
- Four projects: `desktop` (1440×900) runs every spec except `*.mobile.spec.ts`; `mobile` (Pixel 7) runs only `*.mobile.spec.ts`; `desktop-safari` and `desktop-firefox` run only `*.cross.spec.ts`. Mobile-only behavior (hamburger sheet, hidden desktop nav, no horizontal overflow) goes in a `.mobile.spec.ts` file.
- Cover both locales where behavior differs (RTL direction, translated copy), and cover `reducedMotion: "reduce"` for anything animated.
- Select by role and accessible name (`getByRole("button", { name: "…" })`), scoped to a landmark when a name repeats (e.g. the logo link exists in both `banner` and `contentinfo`) — if an element can't be found by role, that's usually an accessibility bug to fix in the component, not a reason to fall back to CSS selectors.

## 12. Lighthouse (required)

- Every UI change also passes `npm run test:lighthouse` (Lighthouse CI, config in `lighthouserc.cjs`) before it's called done, alongside Playwright — it catches real-world performance, accessibility, and SEO issues the e2e suite doesn't (load speed, contrast, missing labels, crawlability).
- It builds the production app and serves it on port 3200, audited 3× per URL against the addresses in `collect.url` (`/`, `/ar`, the built inner pages and the app page); add a new URL to `collect.url` when a page's content/layout differs meaningfully from those.
- Accessibility and Best Practices must score ≥0.95. SEO is asserted per-audit (not the bundled score) — see the comment in `lighthouserc.cjs` for why `canonical` is excluded: Lighthouse misflags a correct self-referencing canonical next to hreflang alternates, which is the pattern Google's own docs recommend, so faking that score would mean breaking real SEO to chase a number.
- Performance is 0.85, not the usual 0.90+: the hero is an interactive client-rendered slideshow, so Lighthouse's throttled mobile run spends real time on hydration before paint (LCP render delay, not TBT/CLS — those are typically perfect). If a change regresses performance further, fix the regression; don't just lower the number again.
