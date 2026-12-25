# App map (generated)

> Generated from the code by `npm run docs:generate`. Do not edit by hand. `npm run check` fails when this file is out of date.

## Screens and where the user can go

An arrow means the screen has a link or navigation call to the other screen.

```mermaid
flowchart LR
  n_achievements["/achievements"]
  n_game_tab["/game-tab"]
  n_game_tab --> n_game
  n_home["/home"]
  n_home --> n_achievements
  n_home --> n_team
  n_home --> n_notifications
  n_home --> n_search
  n_sign_in_tab["/sign-in-tab"]
  n_team["/team"]
  n_forgot_password["/forgot-password"]
  n_forgot_password --> n_
  n_forgot_password --> n_members_home
  n_forgot_password --> n_sign_in
  n_game["/game"]
  n_["/"]
  n_ --> n_home
  n_ --> n_sign_in
  n_members_account["/members/account"]
  n_members_account --> n_home
  n_members_account --> n_members_admin_content
  n_members_account --> n_members_admin_members
  n_members_account --> n_members_admin_record
  n_members_account --> n_members_admin_reports
  n_members_account --> n_members_change_password
  n_members_account --> n_members_contact
  n_members_account --> n_members_delete_account
  n_members_account --> n_members_edit_profile
  n_members_account --> n_members_horse__key_
  n_members_account --> n_members_language
  n_members_account --> n_members_post__key_
  n_members_account --> n_members_report__key_
  n_members_account --> n_members_settings
  n_members_admin_content_horse_new["/members/admin-content-horse-new"]
  n_members_admin_content_horse__key_["/members/admin-content-horse/[key]"]
  n_members_admin_content_horses["/members/admin-content-horses"]
  n_members_admin_content_horses --> n_members_admin_content_horse_new
  n_members_admin_content_horses --> n_members_admin_content_horse__key_
  n_members_admin_content_stable["/members/admin-content-stable"]
  n_members_admin_content_trainer_new["/members/admin-content-trainer-new"]
  n_members_admin_content_trainer__key_["/members/admin-content-trainer/[key]"]
  n_members_admin_content_trainers_order["/members/admin-content-trainers-order"]
  n_members_admin_content_trainers["/members/admin-content-trainers"]
  n_members_admin_content_trainers --> n_members_admin_content_trainer_new
  n_members_admin_content_trainers --> n_members_admin_content_trainer__key_
  n_members_admin_content_trainers --> n_members_admin_content_trainers_order
  n_members_admin_content_win_new["/members/admin-content-win-new"]
  n_members_admin_content_win__key_["/members/admin-content-win/[key]"]
  n_members_admin_content_wins["/members/admin-content-wins"]
  n_members_admin_content_wins --> n_members_admin_content_win__key_
  n_members_admin_content["/members/admin-content"]
  n_members_admin_delete__key_["/members/admin-delete/[key]"]
  n_members_admin_delete__key_ --> n_home
  n_members_admin_invite["/members/admin-invite"]
  n_members_admin_member__key_["/members/admin-member/[key]"]
  n_members_admin_member__key_ --> n_members_admin_delete__key_
  n_members_admin_member__key_ --> n_members_admin_name__key_
  n_members_admin_members["/members/admin-members"]
  n_members_admin_members --> n_members_admin_invite
  n_members_admin_members --> n_members_admin_member__key_
  n_members_admin_name__key_["/members/admin-name/[key]"]
  n_members_admin_record["/members/admin-record"]
  n_members_admin_report__key_["/members/admin-report/[key]"]
  n_members_admin_report__key_ --> n_members_admin_member__key_
  n_members_admin_reports["/members/admin-reports"]
  n_members_admin_reports --> n_members_admin_report__key_
  n_members_change_password["/members/change-password"]
  n_members_change_password --> n_home
  n_members_comments__key_["/members/comments/[key]"]
  n_members_comments__key_ --> n_members_report__key_
  n_members_community["/members/community"]
  n_members_contact["/members/contact"]
  n_members_delete_account["/members/delete-account"]
  n_members_delete_account --> n_home
  n_members_edit_profile["/members/edit-profile"]
  n_members_edit_update__key_["/members/edit-update/[key]"]
  n_members_edit_update__key_ --> n_members_home
  n_members_home["/members/home"]
  n_members_home --> n_home
  n_members_home --> n_members_comments__key_
  n_members_home --> n_members_likes__key_
  n_members_home --> n_members_member__key_
  n_members_home --> n_members_notifications
  n_members_home --> n_members_report__key_
  n_members_home --> n_members_seen__key_
  n_members_horse__key_["/members/horse/[key]"]
  n_members_horse__key_ --> n_win__key_
  n_members_horses["/members/horses"]
  n_members_horses --> n_members_horse__key_
  n_members_language["/members/language"]
  n_members_likes__key_["/members/likes/[key]"]
  n_members_likes__key_ --> n_members_member__key_
  n_members_likes__key_ --> n_members_report__key_
  n_members_member__key_["/members/member/[key]"]
  n_members_member__key_ --> n_members_edit_profile
  n_members_member__key_ --> n_members_horse__key_
  n_members_member__key_ --> n_members_post__key_
  n_members_member__key_ --> n_members_report__key_
  n_members_member__key_ --> n_members_settings
  n_members_new_post["/members/new-post"]
  n_members_new_post --> n_members_home
  n_members_notifications["/members/notifications"]
  n_members_post__key_["/members/post/[key]"]
  n_members_post__key_ --> n_members_comments__key_
  n_members_post__key_ --> n_members_likes__key_
  n_members_post__key_ --> n_members_member__key_
  n_members_post__key_ --> n_members_report__key_
  n_members_post__key_ --> n_members_seen__key_
  n_members_race__id_["/members/race/[id]"]
  n_members_races["/members/races"]
  n_members_races --> n_members_race__id_
  n_members_report__key_["/members/report/[key]"]
  n_members_seen__key_["/members/seen/[key]"]
  n_members_seen__key_ --> n_members_report__key_
  n_members_settings["/members/settings"]
  n_members_settings --> n_home
  n_members_settings --> n_members_admin_content
  n_members_settings --> n_members_admin_members
  n_members_settings --> n_members_admin_record
  n_members_settings --> n_members_admin_reports
  n_members_settings --> n_members_change_password
  n_members_settings --> n_members_contact
  n_members_settings --> n_members_delete_account
  n_members_settings --> n_members_edit_profile
  n_members_settings --> n_members_language
  n_members_trainers["/members/trainers"]
  n_members_trainers --> n_members_member__key_
  n_members_new_update["/members/new-update"]
  n_notifications["/notifications"]
  n_search["/search"]
  n_set_password["/set-password"]
  n_set_password --> n_
  n_set_password --> n_members_home
  n_set_password --> n_sign_in
  n_sign_in["/sign-in"]
  n_sign_in --> n_forgot_password
  n_sign_in --> n_members_home
  n_sign_in --> n_set_password
  n_trainer__key_["/trainer/[key]"]
  n_win__key_["/win/[key]"]
```

| Address | File | Opens |
|---|---|---|
| `/achievements` | `src/app/(tabs)/achievements.tsx` | — |
| `/game-tab` | `src/app/(tabs)/game-tab.tsx` | `/game` |
| `/home` | `src/app/(tabs)/home.tsx` | `/achievements`, `/team`, `/notifications`, `/search` |
| `/sign-in-tab` | `src/app/(tabs)/sign-in-tab.tsx` | — |
| `/team` | `src/app/(tabs)/team.tsx` | — |
| `/forgot-password` | `src/app/forgot-password.tsx` | `/`, `/members/home`, `/sign-in` |
| `/game` | `src/app/game.tsx` | — |
| `/` | `src/app/index.tsx` | `/home`, `/sign-in` |
| `/members/account` | `src/app/members/(home,races,trainers,horses,account)/account.tsx` | `/home`, `/members/admin-content`, `/members/admin-members`, `/members/admin-record`, `/members/admin-reports`, `/members/change-password`, `/members/contact`, `/members/delete-account`, `/members/edit-profile`, `/members/horse/[key]`, `/members/language`, `/members/post/[key]`, `/members/report/[key]`, `/members/settings` |
| `/members/admin-content-horse-new` | `src/app/members/(home,races,trainers,horses,account)/admin-content-horse-new.tsx` | — |
| `/members/admin-content-horse/[key]` | `src/app/members/(home,races,trainers,horses,account)/admin-content-horse/[key].tsx` | — |
| `/members/admin-content-horses` | `src/app/members/(home,races,trainers,horses,account)/admin-content-horses.tsx` | `/members/admin-content-horse-new`, `/members/admin-content-horse/[key]` |
| `/members/admin-content-stable` | `src/app/members/(home,races,trainers,horses,account)/admin-content-stable.tsx` | — |
| `/members/admin-content-trainer-new` | `src/app/members/(home,races,trainers,horses,account)/admin-content-trainer-new.tsx` | — |
| `/members/admin-content-trainer/[key]` | `src/app/members/(home,races,trainers,horses,account)/admin-content-trainer/[key].tsx` | — |
| `/members/admin-content-trainers-order` | `src/app/members/(home,races,trainers,horses,account)/admin-content-trainers-order.tsx` | — |
| `/members/admin-content-trainers` | `src/app/members/(home,races,trainers,horses,account)/admin-content-trainers.tsx` | `/members/admin-content-trainer-new`, `/members/admin-content-trainer/[key]`, `/members/admin-content-trainers-order` |
| `/members/admin-content-win-new` | `src/app/members/(home,races,trainers,horses,account)/admin-content-win-new.tsx` | — |
| `/members/admin-content-win/[key]` | `src/app/members/(home,races,trainers,horses,account)/admin-content-win/[key].tsx` | — |
| `/members/admin-content-wins` | `src/app/members/(home,races,trainers,horses,account)/admin-content-wins.tsx` | `/members/admin-content-win/[key]` |
| `/members/admin-content` | `src/app/members/(home,races,trainers,horses,account)/admin-content.tsx` | — |
| `/members/admin-delete/[key]` | `src/app/members/(home,races,trainers,horses,account)/admin-delete/[key].tsx` | `/home` |
| `/members/admin-invite` | `src/app/members/(home,races,trainers,horses,account)/admin-invite.tsx` | — |
| `/members/admin-member/[key]` | `src/app/members/(home,races,trainers,horses,account)/admin-member/[key].tsx` | `/members/admin-delete/[key]`, `/members/admin-name/[key]` |
| `/members/admin-members` | `src/app/members/(home,races,trainers,horses,account)/admin-members.tsx` | `/members/admin-invite`, `/members/admin-member/[key]` |
| `/members/admin-name/[key]` | `src/app/members/(home,races,trainers,horses,account)/admin-name/[key].tsx` | — |
| `/members/admin-record` | `src/app/members/(home,races,trainers,horses,account)/admin-record.tsx` | — |
| `/members/admin-report/[key]` | `src/app/members/(home,races,trainers,horses,account)/admin-report/[key].tsx` | `/members/admin-member/[key]` |
| `/members/admin-reports` | `src/app/members/(home,races,trainers,horses,account)/admin-reports.tsx` | `/members/admin-report/[key]` |
| `/members/change-password` | `src/app/members/(home,races,trainers,horses,account)/change-password.tsx` | `/home` |
| `/members/comments/[key]` | `src/app/members/(home,races,trainers,horses,account)/comments/[key].tsx` | `/members/report/[key]` |
| `/members/community` | `src/app/members/(home,races,trainers,horses,account)/community.tsx` | — |
| `/members/contact` | `src/app/members/(home,races,trainers,horses,account)/contact.tsx` | — |
| `/members/delete-account` | `src/app/members/(home,races,trainers,horses,account)/delete-account.tsx` | `/home` |
| `/members/edit-profile` | `src/app/members/(home,races,trainers,horses,account)/edit-profile.tsx` | — |
| `/members/edit-update/[key]` | `src/app/members/(home,races,trainers,horses,account)/edit-update/[key].tsx` | `/members/home` |
| `/members/home` | `src/app/members/(home,races,trainers,horses,account)/home.tsx` | `/home`, `/members/comments/[key]`, `/members/likes/[key]`, `/members/member/[key]`, `/members/notifications`, `/members/report/[key]`, `/members/seen/[key]` |
| `/members/horse/[key]` | `src/app/members/(home,races,trainers,horses,account)/horse/[key].tsx` | `/win/[key]` |
| `/members/horses` | `src/app/members/(home,races,trainers,horses,account)/horses.tsx` | `/members/horse/[key]` |
| `/members/language` | `src/app/members/(home,races,trainers,horses,account)/language.tsx` | — |
| `/members/likes/[key]` | `src/app/members/(home,races,trainers,horses,account)/likes/[key].tsx` | `/members/member/[key]`, `/members/report/[key]` |
| `/members/member/[key]` | `src/app/members/(home,races,trainers,horses,account)/member/[key].tsx` | `/members/edit-profile`, `/members/horse/[key]`, `/members/post/[key]`, `/members/report/[key]`, `/members/settings` |
| `/members/new-post` | `src/app/members/(home,races,trainers,horses,account)/new-post.tsx` | `/members/home` |
| `/members/notifications` | `src/app/members/(home,races,trainers,horses,account)/notifications.tsx` | — |
| `/members/post/[key]` | `src/app/members/(home,races,trainers,horses,account)/post/[key].tsx` | `/members/comments/[key]`, `/members/likes/[key]`, `/members/member/[key]`, `/members/report/[key]`, `/members/seen/[key]` |
| `/members/race/[id]` | `src/app/members/(home,races,trainers,horses,account)/race/[id].tsx` | — |
| `/members/races` | `src/app/members/(home,races,trainers,horses,account)/races.tsx` | `/members/race/[id]` |
| `/members/report/[key]` | `src/app/members/(home,races,trainers,horses,account)/report/[key].tsx` | — |
| `/members/seen/[key]` | `src/app/members/(home,races,trainers,horses,account)/seen/[key].tsx` | `/members/report/[key]` |
| `/members/settings` | `src/app/members/(home,races,trainers,horses,account)/settings.tsx` | `/home`, `/members/admin-content`, `/members/admin-members`, `/members/admin-record`, `/members/admin-reports`, `/members/change-password`, `/members/contact`, `/members/delete-account`, `/members/edit-profile`, `/members/language` |
| `/members/trainers` | `src/app/members/(home,races,trainers,horses,account)/trainers.tsx` | `/members/member/[key]` |
| `/members/new-update` | `src/app/members/new-update.tsx` | — |
| `/notifications` | `src/app/notifications.tsx` | — |
| `/search` | `src/app/search.tsx` | — |
| `/set-password` | `src/app/set-password.tsx` | `/`, `/members/home`, `/sign-in` |
| `/sign-in` | `src/app/sign-in.tsx` | `/forgot-password`, `/members/home`, `/set-password` |
| `/trainer/[key]` | `src/app/trainer/[key].tsx` | — |
| `/win/[key]` | `src/app/win/[key].tsx` | — |

## Which code uses which (layers)

An arrow means "imports from". Arrows must only point down: app, features, components and hooks, then lib.

```mermaid
flowchart TD
  napp["app"] --> ncomponents_navigation["components/navigation"]
  napp["app"] --> ncomponents_ui["components/ui"]
  napp["app"] --> nconstants["constants"]
  napp["app"] --> nfeatures_admin["features/admin"]
  napp["app"] --> nfeatures_admin_content["features/admin-content"]
  napp["app"] --> nfeatures_community["features/community"]
  napp["app"] --> nfeatures_community_rules["features/community-rules"]
  napp["app"] --> nfeatures_edit_update["features/edit-update"]
  napp["app"] --> nfeatures_game["features/game"]
  napp["app"] --> nfeatures_home["features/home"]
  napp["app"] --> nfeatures_horses["features/horses"]
  napp["app"] --> nfeatures_launch["features/launch"]
  napp["app"] --> nfeatures_members["features/members"]
  napp["app"] --> nfeatures_new_post["features/new-post"]
  napp["app"] --> nfeatures_notifications["features/notifications"]
  napp["app"] --> nfeatures_post["features/post"]
  napp["app"] --> nfeatures_profile["features/profile"]
  napp["app"] --> nfeatures_public_content["features/public-content"]
  napp["app"] --> nfeatures_races["features/races"]
  napp["app"] --> nfeatures_report["features/report"]
  napp["app"] --> nfeatures_search["features/search"]
  napp["app"] --> nfeatures_settings["features/settings"]
  napp["app"] --> nfeatures_sign_in["features/sign-in"]
  napp["app"] --> nfeatures_team["features/team"]
  napp["app"] --> nfeatures_wins["features/wins"]
  napp["app"] --> nhooks["hooks"]
  napp["app"] --> ni18n["i18n"]
  napp["app"] --> nlib["lib"]
  ncomponents_navigation["components/navigation"] --> ncomponents_ui["components/ui"]
  ncomponents_navigation["components/navigation"] --> nconstants["constants"]
  ncomponents_navigation["components/navigation"] --> nhooks["hooks"]
  ncomponents_ui["components/ui"] --> nconstants["constants"]
  ncomponents_ui["components/ui"] --> nhooks["hooks"]
  ncomponents_ui["components/ui"] --> ni18n["i18n"]
  ncomponents_ui["components/ui"] --> nlib["lib"]
  ncomponents_ui["components/ui"] --> nmessages["messages"]
  ncomponents_wins["components/wins"] --> nhooks["hooks"]
  nfeatures_admin["features/admin"] --> ncomponents_ui["components/ui"]
  nfeatures_admin["features/admin"] --> nconstants["constants"]
  nfeatures_admin["features/admin"] --> nfeatures_notifications["features/notifications"]
  nfeatures_admin["features/admin"] --> nfeatures_races["features/races"]
  nfeatures_admin["features/admin"] --> nfeatures_settings["features/settings"]
  nfeatures_admin["features/admin"] --> nfeatures_trainer_filter["features/trainer-filter"]
  nfeatures_admin["features/admin"] --> nhooks["hooks"]
  nfeatures_admin["features/admin"] --> ni18n["i18n"]
  nfeatures_admin["features/admin"] --> nlib["lib"]
  nfeatures_admin_content["features/admin-content"] --> ncomponents_ui["components/ui"]
  nfeatures_admin_content["features/admin-content"] --> nconstants["constants"]
  nfeatures_admin_content["features/admin-content"] --> nfeatures_admin["features/admin"]
  nfeatures_admin_content["features/admin-content"] --> nfeatures_races["features/races"]
  nfeatures_admin_content["features/admin-content"] --> nfeatures_settings["features/settings"]
  nfeatures_admin_content["features/admin-content"] --> nhooks["hooks"]
  nfeatures_admin_content["features/admin-content"] --> ni18n["i18n"]
  nfeatures_admin_content["features/admin-content"] --> nlib["lib"]
  nfeatures_community["features/community"] --> ncomponents_navigation["components/navigation"]
  nfeatures_community["features/community"] --> ncomponents_ui["components/ui"]
  nfeatures_community["features/community"] --> nconstants["constants"]
  nfeatures_community["features/community"] --> nfeatures_races["features/races"]
  nfeatures_community["features/community"] --> nhooks["hooks"]
  nfeatures_community["features/community"] --> ni18n["i18n"]
  nfeatures_community["features/community"] --> nlib["lib"]
  nfeatures_community_rules["features/community-rules"] --> ncomponents_ui["components/ui"]
  nfeatures_community_rules["features/community-rules"] --> nconstants["constants"]
  nfeatures_community_rules["features/community-rules"] --> nfeatures_settings["features/settings"]
  nfeatures_community_rules["features/community-rules"] --> nhooks["hooks"]
  nfeatures_community_rules["features/community-rules"] --> ni18n["i18n"]
  nfeatures_community_rules["features/community-rules"] --> nlib["lib"]
  nfeatures_community_rules["features/community-rules"] --> nmessages["messages"]
  nfeatures_edit_update["features/edit-update"] --> ncomponents_ui["components/ui"]
  nfeatures_edit_update["features/edit-update"] --> nconstants["constants"]
  nfeatures_edit_update["features/edit-update"] --> nfeatures_new_post["features/new-post"]
  nfeatures_edit_update["features/edit-update"] --> nfeatures_post["features/post"]
  nfeatures_edit_update["features/edit-update"] --> nhooks["hooks"]
  nfeatures_edit_update["features/edit-update"] --> ni18n["i18n"]
  nfeatures_edit_update["features/edit-update"] --> nlib["lib"]
  nfeatures_game["features/game"] --> nassets["assets"]
  nfeatures_game["features/game"] --> ncomponents_navigation["components/navigation"]
  nfeatures_game["features/game"] --> ncomponents_ui["components/ui"]
  nfeatures_game["features/game"] --> nconstants["constants"]
  nfeatures_game["features/game"] --> nfeatures_launch["features/launch"]
  nfeatures_game["features/game"] --> nhooks["hooks"]
  nfeatures_game["features/game"] --> ni18n["i18n"]
  nfeatures_home["features/home"] --> ncomponents_navigation["components/navigation"]
  nfeatures_home["features/home"] --> ncomponents_ui["components/ui"]
  nfeatures_home["features/home"] --> ncomponents_wins["components/wins"]
  nfeatures_home["features/home"] --> nconstants["constants"]
  nfeatures_home["features/home"] --> nfeatures_horses["features/horses"]
  nfeatures_home["features/home"] --> nfeatures_notifications["features/notifications"]
  nfeatures_home["features/home"] --> nfeatures_public_content["features/public-content"]
  nfeatures_home["features/home"] --> nhooks["hooks"]
  nfeatures_home["features/home"] --> ni18n["i18n"]
  nfeatures_home["features/home"] --> nlib["lib"]
  nfeatures_horse_wins["features/horse-wins"] --> ncomponents_ui["components/ui"]
  nfeatures_horse_wins["features/horse-wins"] --> nconstants["constants"]
  nfeatures_horse_wins["features/horse-wins"] --> nfeatures_races["features/races"]
  nfeatures_horse_wins["features/horse-wins"] --> nhooks["hooks"]
  nfeatures_horse_wins["features/horse-wins"] --> ni18n["i18n"]
  nfeatures_horse_wins["features/horse-wins"] --> nlib["lib"]
  nfeatures_horses["features/horses"] --> ncomponents_navigation["components/navigation"]
  nfeatures_horses["features/horses"] --> ncomponents_ui["components/ui"]
  nfeatures_horses["features/horses"] --> nconstants["constants"]
  nfeatures_horses["features/horses"] --> nfeatures_horse_wins["features/horse-wins"]
  nfeatures_horses["features/horses"] --> nfeatures_members["features/members"]
  nfeatures_horses["features/horses"] --> nfeatures_public_content["features/public-content"]
  nfeatures_horses["features/horses"] --> nfeatures_races["features/races"]
  nfeatures_horses["features/horses"] --> nfeatures_trainer_filter["features/trainer-filter"]
  nfeatures_horses["features/horses"] --> nhooks["hooks"]
  nfeatures_horses["features/horses"] --> ni18n["i18n"]
  nfeatures_horses["features/horses"] --> nlib["lib"]
  nfeatures_launch["features/launch"] --> ncomponents_ui["components/ui"]
  nfeatures_launch["features/launch"] --> nconstants["constants"]
  nfeatures_launch["features/launch"] --> nfeatures_home["features/home"]
  nfeatures_launch["features/launch"] --> nfeatures_public_content["features/public-content"]
  nfeatures_launch["features/launch"] --> nfeatures_sign_in["features/sign-in"]
  nfeatures_launch["features/launch"] --> nhooks["hooks"]
  nfeatures_launch["features/launch"] --> ni18n["i18n"]
  nfeatures_launch["features/launch"] --> nlib["lib"]
  nfeatures_members["features/members"] --> ncomponents_navigation["components/navigation"]
  nfeatures_members["features/members"] --> ncomponents_ui["components/ui"]
  nfeatures_members["features/members"] --> nconstants["constants"]
  nfeatures_members["features/members"] --> nfeatures_community["features/community"]
  nfeatures_members["features/members"] --> nfeatures_edit_update["features/edit-update"]
  nfeatures_members["features/members"] --> nfeatures_new_post["features/new-post"]
  nfeatures_members["features/members"] --> nfeatures_notifications["features/notifications"]
  nfeatures_members["features/members"] --> nfeatures_post["features/post"]
  nfeatures_members["features/members"] --> nfeatures_races["features/races"]
  nfeatures_members["features/members"] --> nfeatures_report["features/report"]
  nfeatures_members["features/members"] --> nfeatures_trainer_filter["features/trainer-filter"]
  nfeatures_members["features/members"] --> nhooks["hooks"]
  nfeatures_members["features/members"] --> ni18n["i18n"]
  nfeatures_members["features/members"] --> nlib["lib"]
  nfeatures_new_post["features/new-post"] --> ncomponents_ui["components/ui"]
  nfeatures_new_post["features/new-post"] --> nconstants["constants"]
  nfeatures_new_post["features/new-post"] --> nfeatures_post["features/post"]
  nfeatures_new_post["features/new-post"] --> nhooks["hooks"]
  nfeatures_new_post["features/new-post"] --> ni18n["i18n"]
  nfeatures_new_post["features/new-post"] --> nlib["lib"]
  nfeatures_notifications["features/notifications"] --> ncomponents_ui["components/ui"]
  nfeatures_notifications["features/notifications"] --> nconstants["constants"]
  nfeatures_notifications["features/notifications"] --> nfeatures_launch["features/launch"]
  nfeatures_notifications["features/notifications"] --> nfeatures_members["features/members"]
  nfeatures_notifications["features/notifications"] --> nfeatures_races["features/races"]
  nfeatures_notifications["features/notifications"] --> nhooks["hooks"]
  nfeatures_notifications["features/notifications"] --> ni18n["i18n"]
  nfeatures_notifications["features/notifications"] --> nlib["lib"]
  nfeatures_post["features/post"] --> ncomponents_ui["components/ui"]
  nfeatures_post["features/post"] --> nconstants["constants"]
  nfeatures_post["features/post"] --> nfeatures_members["features/members"]
  nfeatures_post["features/post"] --> nfeatures_races["features/races"]
  nfeatures_post["features/post"] --> nfeatures_report["features/report"]
  nfeatures_post["features/post"] --> nhooks["hooks"]
  nfeatures_post["features/post"] --> ni18n["i18n"]
  nfeatures_post["features/post"] --> nlib["lib"]
  nfeatures_profile["features/profile"] --> ncomponents_navigation["components/navigation"]
  nfeatures_profile["features/profile"] --> ncomponents_ui["components/ui"]
  nfeatures_profile["features/profile"] --> nconstants["constants"]
  nfeatures_profile["features/profile"] --> nfeatures_horses["features/horses"]
  nfeatures_profile["features/profile"] --> nfeatures_members["features/members"]
  nfeatures_profile["features/profile"] --> nfeatures_new_post["features/new-post"]
  nfeatures_profile["features/profile"] --> nfeatures_post["features/post"]
  nfeatures_profile["features/profile"] --> nfeatures_races["features/races"]
  nfeatures_profile["features/profile"] --> nfeatures_report["features/report"]
  nfeatures_profile["features/profile"] --> nhooks["hooks"]
  nfeatures_profile["features/profile"] --> ni18n["i18n"]
  nfeatures_profile["features/profile"] --> nlib["lib"]
  nfeatures_public_content["features/public-content"] --> nfeatures_races["features/races"]
  nfeatures_public_content["features/public-content"] --> ni18n["i18n"]
  nfeatures_public_content["features/public-content"] --> nlib["lib"]
  nfeatures_races["features/races"] --> ncomponents_navigation["components/navigation"]
  nfeatures_races["features/races"] --> ncomponents_ui["components/ui"]
  nfeatures_races["features/races"] --> nconstants["constants"]
  nfeatures_races["features/races"] --> nfeatures_horses["features/horses"]
  nfeatures_races["features/races"] --> nfeatures_members["features/members"]
  nfeatures_races["features/races"] --> nfeatures_trainer_filter["features/trainer-filter"]
  nfeatures_races["features/races"] --> nhooks["hooks"]
  nfeatures_races["features/races"] --> ni18n["i18n"]
  nfeatures_races["features/races"] --> nlib["lib"]
  nfeatures_report["features/report"] --> ncomponents_ui["components/ui"]
  nfeatures_report["features/report"] --> nfeatures_admin["features/admin"]
  nfeatures_report["features/report"] --> nfeatures_settings["features/settings"]
  nfeatures_report["features/report"] --> nhooks["hooks"]
  nfeatures_report["features/report"] --> ni18n["i18n"]
  nfeatures_report["features/report"] --> nlib["lib"]
  nfeatures_search["features/search"] --> ncomponents_ui["components/ui"]
  nfeatures_search["features/search"] --> ncomponents_wins["components/wins"]
  nfeatures_search["features/search"] --> nconstants["constants"]
  nfeatures_search["features/search"] --> nfeatures_horses["features/horses"]
  nfeatures_search["features/search"] --> nfeatures_public_content["features/public-content"]
  nfeatures_search["features/search"] --> nfeatures_team["features/team"]
  nfeatures_search["features/search"] --> nhooks["hooks"]
  nfeatures_search["features/search"] --> ni18n["i18n"]
  nfeatures_search["features/search"] --> nlib["lib"]
  nfeatures_settings["features/settings"] --> ncomponents_navigation["components/navigation"]
  nfeatures_settings["features/settings"] --> ncomponents_ui["components/ui"]
  nfeatures_settings["features/settings"] --> nconstants["constants"]
  nfeatures_settings["features/settings"] --> nfeatures_admin["features/admin"]
  nfeatures_settings["features/settings"] --> nfeatures_notifications["features/notifications"]
  nfeatures_settings["features/settings"] --> nfeatures_profile["features/profile"]
  nfeatures_settings["features/settings"] --> nhooks["hooks"]
  nfeatures_settings["features/settings"] --> ni18n["i18n"]
  nfeatures_settings["features/settings"] --> nlib["lib"]
  nfeatures_sign_in["features/sign-in"] --> ncomponents_ui["components/ui"]
  nfeatures_sign_in["features/sign-in"] --> nconstants["constants"]
  nfeatures_sign_in["features/sign-in"] --> nfeatures_home["features/home"]
  nfeatures_sign_in["features/sign-in"] --> nfeatures_public_content["features/public-content"]
  nfeatures_sign_in["features/sign-in"] --> nfeatures_settings["features/settings"]
  nfeatures_sign_in["features/sign-in"] --> nhooks["hooks"]
  nfeatures_sign_in["features/sign-in"] --> ni18n["i18n"]
  nfeatures_sign_in["features/sign-in"] --> nlib["lib"]
  nfeatures_team["features/team"] --> ncomponents_navigation["components/navigation"]
  nfeatures_team["features/team"] --> ncomponents_ui["components/ui"]
  nfeatures_team["features/team"] --> nconstants["constants"]
  nfeatures_team["features/team"] --> nfeatures_public_content["features/public-content"]
  nfeatures_team["features/team"] --> nhooks["hooks"]
  nfeatures_team["features/team"] --> ni18n["i18n"]
  nfeatures_team["features/team"] --> nlib["lib"]
  nfeatures_trainer_filter["features/trainer-filter"] --> ncomponents_ui["components/ui"]
  nfeatures_trainer_filter["features/trainer-filter"] --> nconstants["constants"]
  nfeatures_trainer_filter["features/trainer-filter"] --> nhooks["hooks"]
  nfeatures_trainer_filter["features/trainer-filter"] --> ni18n["i18n"]
  nfeatures_wins["features/wins"] --> ncomponents_navigation["components/navigation"]
  nfeatures_wins["features/wins"] --> ncomponents_ui["components/ui"]
  nfeatures_wins["features/wins"] --> ncomponents_wins["components/wins"]
  nfeatures_wins["features/wins"] --> nconstants["constants"]
  nfeatures_wins["features/wins"] --> nfeatures_public_content["features/public-content"]
  nfeatures_wins["features/wins"] --> nfeatures_races["features/races"]
  nfeatures_wins["features/wins"] --> nhooks["hooks"]
  nfeatures_wins["features/wins"] --> ni18n["i18n"]
  nfeatures_wins["features/wins"] --> nlib["lib"]
  nhooks["hooks"] --> nconstants["constants"]
  nhooks["hooks"] --> ni18n["i18n"]
  nhooks["hooks"] --> nlib["lib"]
  ni18n["i18n"] --> nlib["lib"]
  ni18n["i18n"] --> nmessages["messages"]
  nlib["lib"] --> ni18n["i18n"]
```
