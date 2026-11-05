# App map (generated)

> Generated from the code by `npm run docs:generate`. Do not edit by hand. `npm run check` fails when this file is out of date.

## Screens and where the user can go

An arrow means the screen has a link or navigation call to the other screen.

```mermaid
flowchart LR
  n_["/"]
  n_ --> n_sign_in
  n_sign_in["/sign-in"]
```

| Address | File | Opens |
|---|---|---|
| `/` | `src/app/index.tsx` | `/sign-in` |
| `/sign-in` | `src/app/sign-in.tsx` | — |

## Which code uses which (layers)

An arrow means "imports from". Arrows must only point down: app, features, components and hooks, then lib.

```mermaid
flowchart TD
  napp["app"] --> nconstants["constants"]
  napp["app"] --> nfeatures_sign_in["features/sign-in"]
  napp["app"] --> nhooks["hooks"]
  napp["app"] --> ni18n["i18n"]
  ncomponents_ui["components/ui"] --> nconstants["constants"]
  ncomponents_ui["components/ui"] --> nhooks["hooks"]
  nfeatures_sign_in["features/sign-in"] --> ncomponents_ui["components/ui"]
  nfeatures_sign_in["features/sign-in"] --> ni18n["i18n"]
  nhooks["hooks"] --> nconstants["constants"]
  ni18n["i18n"] --> nmessages["messages"]
```
