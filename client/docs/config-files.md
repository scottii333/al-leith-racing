# Config files — behind-the-scenes settings

[← back to the guide](./README.md)

These files don't represent a visible "feature" of the site — they're project-wide settings that control how the site is built, styled, and checked. Listed here mainly for completeness, so nothing in the project is undocumented.

| File | Plain-language purpose |
|---|---|
| `next.config.ts` | The main build settings for the site. Also sets up the language system (see [translations.md](./translations.md)) and tells the site to serve photos in modern, smaller file formats when a visitor's browser supports them, and what a visitor's browser may load on our pages (see [security-headers.md](./security-headers.md)) |
| `postcss.config.mjs` | A small settings file that enables the styling tool the site uses (Tailwind CSS) — see [design-system.md](./design-system.md) |
| `components.json` | Settings for the tool that generates the small reusable interface pieces (see [shared-pieces.md](./shared-pieces.md)) — controls their visual style and where generated files get placed |
| `eslint.config.mjs` | Automated code-quality rules — catches common mistakes before they ship |
| `tsconfig.json` | Settings for TypeScript, the typed version of JavaScript this project is written in — helps catch certain bugs before the code ever runs |
