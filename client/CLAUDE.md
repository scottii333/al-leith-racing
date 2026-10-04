@AGENTS.md

# Al Leith Racing — Architecture & Rules

Horse racing website for Al Leith. These rules govern every feature built in this app, in priority order. When a decision trades one against another, higher-priority wins.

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
- Keyboard-operable interactive components (shadcn/Radix gives this by default — don't break it with custom overrides).

## 4. Separation of Concerns

- `src/app` — routes, layouts, metadata, and composition only. No business logic, no data transforms living in page files.
- `src/components/ui` — shadcn primitives (generated, kept close to upstream — customize via tokens, not by forking logic).
- `src/components/<domain>` — composed, feature-specific components (e.g. `components/races/RaceCard.tsx`) built from `ui` primitives.
- `src/lib` — data access, API clients, query functions. Server Components call these directly; Client Components never call external services directly.
- `src/lib/animations` — GSAP timelines/hooks, isolated from component markup so a component's JSX stays readable.
- `src/i18n` — locale config, dictionaries/message catalogs, routing config. Nothing else imports raw translation files directly.
- `src/styles` / design tokens — colors, spacing, type scale as CSS variables / Tailwind theme config, not hardcoded in components.
- No cross-layer imports upward (a `lib` module never imports from `components`; a `ui` primitive never imports a domain component).

## 5. UI/UX — intentional, not generic

- Brand palette ("old money", navy-led) — defined as tokens in `src/app/globals.css`, never as raw hex in components: page `background` = ivory-sand beige (`beige-200`), `primary` = deep navy (`navy-700`, dominant color — chrome, headers, primary actions), `secondary` = olive (`olive-500`, supporting accent), `accent`/`destructive` = deep burgundy-red (`red-600`, sparing use — CTAs, highlights, alerts), `card`/`popover` surfaces sit one step lighter (`beige-50`) than the page background so they still read as surfaces, body text = `navy-900` (near-black ink, not pure black). Full 50–900/400 scales exist for navy/olive/red/beige for when a tint/shade is needed — reach for the semantic token (`bg-primary`, `text-muted-foreground`) first, the raw scale (`bg-navy-200`) only when no semantic token fits. Dark mode re-maps the same semantics (navy page, beige ink) rather than just inverting values.
- No default shadcn look-and-feel shipped as-is: every primitive is themed to Al Leith's brand (racing-specific palette, type, motion) before it ships.
- No stock "SaaS landing page" layout patterns copy-pasted — design decisions should read as made for a racing/equestrian brand, not a generic template.
- Motion is purposeful (reinforces hierarchy, guides attention on scroll — race results, countdowns, hero imagery) — never decorative animation for its own sake.
- Dark/light theme both designed intentionally, not just inverted colors.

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

## 8. Animation — GSAP

- GSAP (with ScrollTrigger where needed) is the standard for scroll-driven and complex sequenced motion; CSS transitions/Tailwind for simple hover/focus states — don't reach for GSAP when CSS suffices.
- Timelines live in `src/lib/animations`, wired up via a small hook (`useGsapTimeline`-style) — components stay declarative.
- Always clean up (`gsap.context()` / `useGSAP` from `@gsap/react`) on unmount to avoid leaks across route changes in the App Router.
- Must degrade gracefully under `prefers-reduced-motion` (see Accessibility).

## 9. Components — shadcn/ui

- shadcn/ui (Radix primitives + Tailwind) is the component foundation for every interactive UI element (dialogs, forms, dropdowns, tabs, etc.) — don't hand-roll what shadcn already covers accessibly.
- Generated components live in `src/components/ui` and are customized via the project's Tailwind theme/tokens, not by editing upstream logic unless necessary — and documented when they are.
- Forms use shadcn's form components + a schema validator (e.g. Zod) for shared client/server validation.

## 10. Multilingual (UK English, French, Arabic, English)

- Locales: `en-GB` (default — UK English), `fr` (France), `ar` (Arabic), `en` (international English) — routed via Next.js App Router i18n (`[locale]` segment) with `next-intl` (or equivalent) for message catalogs.
- Arabic is RTL: `dir="rtl"` set on `<html>` per-locale, layouts/components built with logical CSS properties (`margin-inline-start`, not `margin-left`) so mirroring is automatic, not special-cased per component.
- Every route has `alternates.languages` hreflang entries across all four locales for SEO.
- No hardcoded user-facing strings in components — all copy sourced from locale message catalogs, including alt text, aria-labels, and form error messages.
- Dates, numbers, and currency formatted via `Intl` APIs per-locale, not manually string-built.
- Locale switch preserves the current route/content (same race page in any language), not a redirect to a localized homepage.
