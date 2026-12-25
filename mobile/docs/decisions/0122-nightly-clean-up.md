# 0122 — A nightly clean-up deletes the photos and videos nobody needs any more

**State:** Accepted for production (owner, 2026-12-26): it will delete there once production is deployed. Preview and development only report   **Date:** 2026-12-24   **Builds on:** [0096](./0096-media-bucket-as-code.md) (the photo and video bucket)

**In plain words:** when a photo or video is removed or replaced, its file stays in storage. Our privacy policy says it goes after 30 days. A small task runs every night, looks for files nobody needs, and deletes them. A place only counts until deleting is switched on for it: it is switched on for production, which will delete once deployed, and off for Preview and development.

## What we propose

- **When:** every night at 03:40 in the UAE, as its own small task made from the server's image, then it stops. EventBridge Scheduler (AWS's alarm clock) starts it.
- **What goes:** the files of an update or a horse removed more than **14 days** ago; files never posted, or replaced by another; notifications that are read and older than 90 days; the push address of a phone with no account that did not open the app for 90 days.
- **14 + 14 days:** a removed thing can be brought back for 14 days. Then the file is deleted, and in production storage keeps a hidden copy for 14 more days, for a mistake of ours. Together that stays inside the promised 30.
- **After its files are gone,** an update cannot be brought back: the server says so. A horse can, without its photo.
- **An open report keeps the files:** while a member's report about an update is open, the photos and videos of that update stay, also when the trainer took one out or removed the update, so the system admin still sees what was reported. A photo taken out has no link to its update any more, so every file of that trainer that nothing uses waits too. When the report is closed, the normal days apply again, counted from the removal.
- **What can never go:** a file something still uses, a file younger than 2 days, a file with a name we did not make, and the public team and win photos (only counted). At most 100 files a night; the rest wait for the next.
- **Two locks on deleting:** the setting `cleanUpDeletes` in `infra/lib/config/environments.ts` is on for production only. Where it is off, the task has no permission to delete a file or to forget a phone at SNS either. For rows in the database (read notifications, phones) only the setting counts.
- **One line in the log** for each run, with numbers and never a name. An alarm mails when no run finished for two days.

## Cost

About 12 US cents a month for each place: 2 for the task, 10 for the alarm.

## Pros (what we gain)

- We do what the privacy policy says, without anyone remembering it.
- Storage does not grow with files nobody can see.

## Cons and risks (what it costs)

- A mistake in the rules would delete a real photo. That is why Preview only reports, a night is limited to 100 files and production keeps the hidden copy.
- Once deployed, production will delete from its first night, with no nights of only counting there, so its first lines are read ([go-live.md](../go-live.md), step 25).
- A report that is never closed keeps its files for as long, so reports must be handled.
- More than 100 files on one day take more than one night. The log line says how many wait.
- A `cdk deploy` must be told which image runs, so this task gets the same one as the server ([0098](./0098-server-as-code.md)).

## Other options we turned down, and why

- **A rule in S3 alone:** S3 can delete by age, but it does not know which file is still in use.
- **A timer inside the server:** two copies would both run it, next to people's requests.
- **AWS Lambda:** a second way to build and deploy our code, for a job of one minute.
- **Delete at the moment of removing:** then a mistake can never be undone.

## For the owner

**Decided (owner, 2026-12-26):** production really deletes, once it is deployed. The code follows the advice in the first two rows. The third matters only before Preview deletes too.

| Question | Our advice |
|---|---|
| 14 days to bring back, then 14 days of hidden copy? | Yes |
| Also delete public team and win photos that were replaced? | Not yet: first a month without surprises |
| Hidden copies (versioning) in Preview too? | Yes, before deleting is switched on there: cents, and it is tried the way production works |

## Reconsider when

The log says for a week that files are waiting, or the privacy policy promises another number of days.
