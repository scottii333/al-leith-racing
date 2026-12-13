# Code and writing conventions

**In plain words:** one set of habits so that any developer (or AI helper) can read, trust and change any file quickly. Rules marked **(robot)** are checked automatically: `npm run check` fails if they are broken.

## 1. Plain language, for everyone (most important writing rule)

- Everything written for people must be understandable by someone who is **not** technical, such as a project manager: documents, comments, error messages, and explanations in chat.
- Use short sentences and everyday words. If a technical word is truly needed, explain it right there or link to the [glossary](./glossary.md).
- Every doc begins with **"In plain words:"** (one to three sentences anyone can follow). Technical detail comes after it.
- Explain **why**, not only what, and use examples.

## 2. Comments

- At most **2 sentences**, in plain words. Say *why* the code is like this, not what it does.
- If you need more than 2 sentences, the code is too complicated: simplify it, or move the explanation to a doc.
- Checked automatically: `npm run comments:check` (part of `npm run check`) fails with the file and line of any longer comment. Dots in numbers, file names, `code` and short forms such as e.g. do not count as sentence ends ([decision 0041](./decisions/0041-comment-length-check.md)).
- No commented-out code. Git remembers the old version.

## 3. TypeScript always

- All app code in `src/` is **TypeScript** (`.ts`, `.tsx`). No plain JavaScript files.
- The only JavaScript files are the settings files that their tools require in that form (`tailwind.config.js`, `metro.config.js`, `babel.config.js`, `eslint.config.js`) and the docs tooling.
- Strict mode is on, plus `noUncheckedIndexedAccess` (looking up an item that may not exist must be handled). **(robot)**
- No `any` **(robot)**. Use `unknown` and check it.
- No `@ts-ignore`. `@ts-expect-error` only with a written reason of at least 10 characters **(robot)**.
- Do not force a type with `as` to silence an error. Fix the type.
- **Why:** TypeScript catches many mistakes before the app is run. **Cost:** a little more typing at the start.

## 4. Functions and files

- One job per function. If you need "and" to describe it, split it.
- At most 40 lines per function in logic files, 80 in screens and components **(robot)**.
- At most 4 inputs **(robot)**, nesting no deeper than 3 **(robot)**, complexity at most 10 **(robot)**.
- At most 200 lines per file **(robot)**.
- Return early instead of nesting `if` blocks.
- No unnecessary logic: no function that only calls another, no option nobody uses, no code path that cannot happen.

## 5. Names

| Thing | Style | Example |
|---|---|---|
| File and folder | lower-case, hyphenated, says what it is | `sign-in-form.tsx`, `use-theme.ts` |
| Component | PascalCase, same name as its file | `SignInForm` |
| Hook (reusable logic) | `use` + what it gives | `useTheme` |
| Function | verb + thing | `getRaceDays`, `formatPrice` |
| True/false value | reads as a question | `isLoading`, `hasError` |
| Type | PascalCase noun | `RaceDay` |
| Test | next to its file, ending `.test.ts` | `index.test.ts` |

No abbreviations a new reader would have to guess (`btn`, `cfg`). No initials for people.

## 6. Styling (NativeWind)

- Style with `className`. Values come only from `tokens.json`. Ordinary Tailwind values like `p-4` or `bg-blue-500` do not exist on purpose.
- No one-off values like `bg-[#fff]` or `w-[37px]` **(robot)**, and no hex colours in code **(robot)**. Add a token instead.
- Use start/end classes, never left/right **(robot)**: `ms-`, `me-`, `ps-`, `pe-`, `text-start`. Arabic then mirrors by itself.
- Write whole class names. `bg-${name}` cannot be seen by Tailwind. Write `isPrimary ? 'bg-primary' : 'bg-transparent'`.
- Use `style` only for a value that changes while the app runs. Code that cannot use a class reads colours from `useTheme()`.
- Components do not accept a `className` from outside. Layout belongs to the parent's wrapper.
- Layout rules for phones and tablets: [responsive.md](./responsive.md).
- Class order is fixed by Prettier (`npm run format`).

## 7. Imports

- Use the `@/` shortcut, never `../../`.
- Only import downwards through the layers in [architecture.md](./architecture.md) **(robot)**.
- Backend company libraries are imported only inside `src/lib` **(robot)**.

## 8. Errors

- Every call that can fail is handled where a person can be told, with a plain message from `src/messages`.
- Log with `console.warn` or `console.error` only **(robot)**. Never log passwords, tokens or personal data.
- Never hide an error with an empty `catch`.
- A busy state (`setBusy(true)`) is always turned off in a `finally`, so an unexpected error never leaves a button spinning. A tap that saves goes through `usePressOnce` ([shared-pieces.md](./shared-pieces.md)).

## 9. Words and accessibility

- Every word a person sees comes from `src/messages/{en,ar}.json`, both files together.
- Every tappable thing has a role and a spoken label from the messages.

## 10. Explain the why (tools and logic)

Whenever a new tool, library or pattern is added, or logic is not obvious, the developer (or AI helper) must tell the project owner, **before or while adding it**, in plain words:

1. **What it is for.**
2. **Pros** (what we gain).
3. **Cons and risks** (what it costs, what could go wrong).
4. **Other options** and why they were not chosen.

Then write it as a one-page decision in [decisions/](./decisions/README.md). For small logic, a 2-sentence comment explains why, and the feature's doc has a "Why it works this way" note.

## 11. Tests travel with the code

Every change that adds or changes logic or screens adds or updates tests in the same change. See [testing.md](./testing.md). A change without tests is not finished.

## 12. Small, focused changes

- One change does one thing. Do not tidy unrelated code in the same change.
- Remove what your change made unused (imports, options, files) in the same change.
- Run `npm run format`, then `npm run check`. It must pass.
