# Translations — English & Arabic

[← back to the guide](./README.md)

The site exists in two languages: English (`en`) and Arabic (`ar`). Every single piece of text shown to a visitor — menu labels, buttons, headlines — comes from a translation file, never typed directly into the page.

## Where the actual words live

- `messages/en.json` — every English word/phrase on the site
- `messages/ar.json` — the same list, in Arabic

Both files are organized into the same sections (header text, menu labels, homepage text, footer text, etc.), so a translator can go section by section and know exactly what matches what between the two languages.

## How the language system works

| File | What it does |
|---|---|
| `src/i18n/routing.ts` | The master settings: which languages exist (`en`, `ar`), which one is the default (`en`), and which one reads right-to-left (`ar`) |
| `src/i18n/navigation.ts` | A set of helper tools other parts of the site use so that every link automatically includes the right language in its web address |
| `src/i18n/request.ts` | Loads the correct translation file (`en.json` or `ar.json`) depending on which language the visitor is viewing |
| `src/proxy.ts` | Shows the English homepage at the bare address, forwards `/en` there, and sends other addresses without a language to their English page |

## Switching languages

Clicking the language button (see [header.md](./header.md)) swaps the whole site's text and direction — but keeps the visitor on the exact same page. If you're reading the Calendar page in English and switch to Arabic, you land on the Arabic Calendar page, not the Arabic homepage.

## Arabic reads right-to-left

When Arabic is selected, the whole page direction flips — text, menus, and spacing all mirror to read right-to-left instead of left-to-right. This is handled automatically by the layout, not recreated by hand on every page.
