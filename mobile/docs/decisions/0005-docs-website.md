# 0005 — Documentation website with diagrams

**State:** Accepted   **Date:** 2026-11-05

**In plain words:** the docs open as a normal website on this computer, with pictures that show which screen a tap opens and where data goes. Some pictures are made from the code by a script, so they cannot go out of date.

## What we decided
Use **VitePress** (a documentation website tool) with **Mermaid** (draws diagrams from text). It is a small separate package in `docs/`, never part of the app. It runs only at `http://localhost:5173`. The screen map and layer map are generated from the code (`npm run docs:generate`) and `npm run check` fails if they are old.

## Pros
- A manager or non-technical person can browse the docs and see the flow without opening code.
- Diagrams are text in the same files as the docs, saved in git, easy to update in the same change.
- Generated diagrams cannot drift from the code.
- The sidebar builds itself, so a new doc appears with no extra step.
- The same files also show in GitHub and VS Code.

## Cons and risks
- Another tool to keep updated. Its packages needed security fixes (we pin patched versions).
- Hand-drawn diagrams can still go stale if someone forgets. Only a rule and review protect them.
- Only the screen and layer maps are generated; richer diagrams stay manual.
- Must never be published, since it describes how the system is built.

## Other options we turned down
- **Plain markdown only:** zero tooling, but no site and no search.
- **Docusaurus:** very capable, but heavier than we need.
- **Storybook / design tools:** good for component galleries, not for flows and architecture.
- **A drawing tool such as Figma or draw.io:** nice pictures, but they go stale because they are not in the repository.

## Reconsider when
We need the docs shared online with the team (then host them privately behind a login), or the maps need more detail than the script can read from code.
