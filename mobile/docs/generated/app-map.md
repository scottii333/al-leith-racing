# App map (generated)

> Generated from the code by `npm run docs:generate`. Do not edit by hand. `npm run check` fails when this file is out of date.

## Screens and where the user can go

An arrow means the screen has a link or navigation call to the other screen.

```mermaid
flowchart LR
  n_achievements["/achievements"]
  n_achievements --> n_sign_in
  n_home["/home"]
  n_home --> n_achievements
  n_home --> n_team
  n_home --> n_sign_in
  n_search["/search"]
  n_team["/team"]
  n_team --> n_sign_in
  n_["/"]
  n_ --> n_home
  n_members_account["/members/account"]
  n_members_account --> n_home
  n_members_account --> n_members_edit_profile
  n_members_account --> n_members_home
  n_members_account --> n_members_horse__key_
  n_members_community["/members/community"]
  n_members_community --> n_members_home
  n_members_community --> n_members_member__key_
  n_members_edit_profile["/members/edit-profile"]
  n_members_home["/members/home"]
  n_members_home --> n_members_community
  n_members_home --> n_members_member__key_
  n_members_horse__key_["/members/horse/[key]"]
  n_members_horse__key_ --> n_members_horses
  n_members_horse__key_ --> n_win__key_
  n_members_horses["/members/horses"]
  n_members_horses --> n_members_horse__key_
  n_members_member__key_["/members/member/[key]"]
  n_members_member__key_ --> n_home
  n_members_member__key_ --> n_members_edit_profile
  n_members_member__key_ --> n_members_home
  n_members_member__key_ --> n_members_horse__key_
  n_members_races["/members/races"]
  n_sign_in["/sign-in"]
  n_sign_in --> n_members_home
  n_trainer__key_["/trainer/[key]"]
  n_win__key_["/win/[key]"]
  n_win__key_ --> n_home
```

| Address | File | Opens |
|---|---|---|
| `/achievements` | `src/app/(tabs)/achievements.tsx` | `/sign-in` |
| `/home` | `src/app/(tabs)/home.tsx` | `/achievements`, `/team`, `/sign-in` |
| `/search` | `src/app/(tabs)/search/index.tsx` | — |
| `/team` | `src/app/(tabs)/team.tsx` | `/sign-in` |
| `/` | `src/app/index.tsx` | `/home` |
| `/members/account` | `src/app/members/(home,horses,account)/account.tsx` | `/home`, `/members/edit-profile`, `/members/home`, `/members/horse/[key]` |
| `/members/community` | `src/app/members/(home,horses,account)/community.tsx` | `/members/home`, `/members/member/[key]` |
| `/members/edit-profile` | `src/app/members/(home,horses,account)/edit-profile.tsx` | — |
| `/members/home` | `src/app/members/(home,horses,account)/home.tsx` | `/members/community`, `/members/member/[key]` |
| `/members/horse/[key]` | `src/app/members/(home,horses,account)/horse/[key].tsx` | `/members/horses`, `/win/[key]` |
| `/members/horses` | `src/app/members/(home,horses,account)/horses.tsx` | `/members/horse/[key]` |
| `/members/member/[key]` | `src/app/members/(home,horses,account)/member/[key].tsx` | `/home`, `/members/edit-profile`, `/members/home`, `/members/horse/[key]` |
| `/members/races` | `src/app/members/races.tsx` | — |
| `/sign-in` | `src/app/sign-in.tsx` | `/members/home` |
| `/trainer/[key]` | `src/app/trainer/[key].tsx` | — |
| `/win/[key]` | `src/app/win/[key].tsx` | `/home` |

## Which code uses which (layers)

An arrow means "imports from". Arrows must only point down: app, features, components and hooks, then lib.

```mermaid
flowchart TD
  napp["app"] --> nconstants["constants"]
  napp["app"] --> nfeatures_community["features/community"]
  napp["app"] --> nfeatures_home["features/home"]
  napp["app"] --> nfeatures_horses["features/horses"]
  napp["app"] --> nfeatures_members["features/members"]
  napp["app"] --> nfeatures_profile["features/profile"]
  napp["app"] --> nfeatures_races["features/races"]
  napp["app"] --> nfeatures_search["features/search"]
  napp["app"] --> nfeatures_sign_in["features/sign-in"]
  napp["app"] --> nfeatures_team["features/team"]
  napp["app"] --> nfeatures_wins["features/wins"]
  napp["app"] --> nhooks["hooks"]
  napp["app"] --> ni18n["i18n"]
  napp["app"] --> nlib["lib"]
  ncomponents_ui["components/ui"] --> nconstants["constants"]
  ncomponents_ui["components/ui"] --> nhooks["hooks"]
  ncomponents_wins["components/wins"] --> nconstants["constants"]
  ncomponents_wins["components/wins"] --> ni18n["i18n"]
  ncomponents_wins["components/wins"] --> nlib["lib"]
  nfeatures_community["features/community"] --> ncomponents_ui["components/ui"]
  nfeatures_community["features/community"] --> nconstants["constants"]
  nfeatures_community["features/community"] --> nfeatures_races["features/races"]
  nfeatures_community["features/community"] --> nfeatures_team["features/team"]
  nfeatures_community["features/community"] --> nhooks["hooks"]
  nfeatures_community["features/community"] --> ni18n["i18n"]
  nfeatures_community["features/community"] --> nlib["lib"]
  nfeatures_home["features/home"] --> ncomponents_ui["components/ui"]
  nfeatures_home["features/home"] --> ncomponents_wins["components/wins"]
  nfeatures_home["features/home"] --> nconstants["constants"]
  nfeatures_home["features/home"] --> nhooks["hooks"]
  nfeatures_home["features/home"] --> ni18n["i18n"]
  nfeatures_home["features/home"] --> nlib["lib"]
  nfeatures_horses["features/horses"] --> ncomponents_ui["components/ui"]
  nfeatures_horses["features/horses"] --> nconstants["constants"]
  nfeatures_horses["features/horses"] --> nfeatures_home["features/home"]
  nfeatures_horses["features/horses"] --> nfeatures_races["features/races"]
  nfeatures_horses["features/horses"] --> nhooks["hooks"]
  nfeatures_horses["features/horses"] --> ni18n["i18n"]
  nfeatures_horses["features/horses"] --> nlib["lib"]
  nfeatures_members["features/members"] --> ncomponents_ui["components/ui"]
  nfeatures_members["features/members"] --> nconstants["constants"]
  nfeatures_members["features/members"] --> nfeatures_community["features/community"]
  nfeatures_members["features/members"] --> nfeatures_home["features/home"]
  nfeatures_members["features/members"] --> nfeatures_team["features/team"]
  nfeatures_members["features/members"] --> nhooks["hooks"]
  nfeatures_members["features/members"] --> ni18n["i18n"]
  nfeatures_members["features/members"] --> nlib["lib"]
  nfeatures_profile["features/profile"] --> ncomponents_ui["components/ui"]
  nfeatures_profile["features/profile"] --> nconstants["constants"]
  nfeatures_profile["features/profile"] --> nfeatures_horses["features/horses"]
  nfeatures_profile["features/profile"] --> nfeatures_members["features/members"]
  nfeatures_profile["features/profile"] --> nfeatures_races["features/races"]
  nfeatures_profile["features/profile"] --> nfeatures_team["features/team"]
  nfeatures_profile["features/profile"] --> nhooks["hooks"]
  nfeatures_profile["features/profile"] --> ni18n["i18n"]
  nfeatures_profile["features/profile"] --> nlib["lib"]
  nfeatures_races["features/races"] --> ncomponents_ui["components/ui"]
  nfeatures_races["features/races"] --> nconstants["constants"]
  nfeatures_races["features/races"] --> nfeatures_home["features/home"]
  nfeatures_races["features/races"] --> nhooks["hooks"]
  nfeatures_races["features/races"] --> ni18n["i18n"]
  nfeatures_races["features/races"] --> nlib["lib"]
  nfeatures_search["features/search"] --> ncomponents_ui["components/ui"]
  nfeatures_search["features/search"] --> ncomponents_wins["components/wins"]
  nfeatures_search["features/search"] --> nconstants["constants"]
  nfeatures_search["features/search"] --> nfeatures_team["features/team"]
  nfeatures_search["features/search"] --> nhooks["hooks"]
  nfeatures_search["features/search"] --> ni18n["i18n"]
  nfeatures_search["features/search"] --> nlib["lib"]
  nfeatures_sign_in["features/sign-in"] --> ncomponents_ui["components/ui"]
  nfeatures_sign_in["features/sign-in"] --> nconstants["constants"]
  nfeatures_sign_in["features/sign-in"] --> nfeatures_home["features/home"]
  nfeatures_sign_in["features/sign-in"] --> nhooks["hooks"]
  nfeatures_sign_in["features/sign-in"] --> ni18n["i18n"]
  nfeatures_sign_in["features/sign-in"] --> nlib["lib"]
  nfeatures_team["features/team"] --> ncomponents_ui["components/ui"]
  nfeatures_team["features/team"] --> nconstants["constants"]
  nfeatures_team["features/team"] --> nhooks["hooks"]
  nfeatures_team["features/team"] --> ni18n["i18n"]
  nfeatures_team["features/team"] --> nlib["lib"]
  nfeatures_wins["features/wins"] --> ncomponents_ui["components/ui"]
  nfeatures_wins["features/wins"] --> ncomponents_wins["components/wins"]
  nfeatures_wins["features/wins"] --> nconstants["constants"]
  nfeatures_wins["features/wins"] --> nhooks["hooks"]
  nfeatures_wins["features/wins"] --> ni18n["i18n"]
  nfeatures_wins["features/wins"] --> nlib["lib"]
  nhooks["hooks"] --> nconstants["constants"]
  nhooks["hooks"] --> ni18n["i18n"]
  nhooks["hooks"] --> nlib["lib"]
  ni18n["i18n"] --> nmessages["messages"]
  nlib["lib"] --> ni18n["i18n"]
```
