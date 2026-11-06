# App map (generated)

> Generated from the code by `npm run docs:generate`. Do not edit by hand. `npm run check` fails when this file is out of date.

## Screens and where the user can go

An arrow means the screen has a link or navigation call to the other screen.

```mermaid
flowchart LR
  n_achievements["/achievements"]
  n_home["/home"]
  n_home --> n_achievements
  n_home --> n_
  n_home --> n_sign_in
  n_search_search["/search/search"]
  n_team["/team"]
  n_["/"]
  n_ --> n_home
  n_sign_in["/sign-in"]
```

| Address | File | Opens |
|---|---|---|
| `/achievements` | `src/app/(tabs)/achievements.tsx` | — |
| `/home` | `src/app/(tabs)/home.tsx` | `/achievements`, `/`, `/sign-in` |
| `/search/search` | `src/app/(tabs)/search/search.tsx` | — |
| `/team` | `src/app/(tabs)/team.tsx` | — |
| `/` | `src/app/index.tsx` | `/home` |
| `/sign-in` | `src/app/sign-in.tsx` | — |

## Which code uses which (layers)

An arrow means "imports from". Arrows must only point down: app, features, components and hooks, then lib.

```mermaid
flowchart TD
  napp["app"] --> ncomponents_ui["components/ui"]
  napp["app"] --> nconstants["constants"]
  napp["app"] --> nfeatures_home["features/home"]
  napp["app"] --> nfeatures_sign_in["features/sign-in"]
  napp["app"] --> nhooks["hooks"]
  napp["app"] --> ni18n["i18n"]
  napp["app"] --> nlib["lib"]
  ncomponents_ui["components/ui"] --> nconstants["constants"]
  ncomponents_ui["components/ui"] --> nhooks["hooks"]
  nfeatures_home["features/home"] --> ncomponents_ui["components/ui"]
  nfeatures_home["features/home"] --> nconstants["constants"]
  nfeatures_home["features/home"] --> nhooks["hooks"]
  nfeatures_home["features/home"] --> ni18n["i18n"]
  nfeatures_home["features/home"] --> nlib["lib"]
  nfeatures_sign_in["features/sign-in"] --> ncomponents_ui["components/ui"]
  nfeatures_sign_in["features/sign-in"] --> nconstants["constants"]
  nfeatures_sign_in["features/sign-in"] --> nhooks["hooks"]
  nfeatures_sign_in["features/sign-in"] --> ni18n["i18n"]
  nhooks["hooks"] --> nconstants["constants"]
  ni18n["i18n"] --> nmessages["messages"]
  nlib["lib"] --> ni18n["i18n"]
```
