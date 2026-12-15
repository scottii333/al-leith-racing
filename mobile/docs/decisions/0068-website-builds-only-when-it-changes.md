# 0068 — The website builds on Vercel only when the website changes

**State:** Accepted (the owner set it in Vercel, 2026-12-15; checked the same day on pull request #225 and on `main`)   **Date:** 2026-12-15

**In plain words:** Vercel hosts the website (`client/`). It used to build a full copy of the website for every pull request and every change on `main`, even when only the phone app or our server changed, which is nearly every change. On 15 December 2026 those copies filled the 10 GB of storage that Vercel's free plan (Hobby) allows. Now Vercel first asks "did this change touch the website folder?" and builds only when the answer is yes. For any other change it stops at once, and its check on GitHub says "Canceled by Ignored Build Step", which still counts as passed.

## What we decided

- The website's Vercel project (`al-leith-racing`, which starts in the `client` folder) has its **Ignored Build Step** setting on "Only build if there are changes in a folder", with the command `git diff HEAD^ HEAD --quiet -- .`. Because the project starts in `client/`, the `.` means the website folder.
- When the latest commit does not touch `client/`, the command answers "nothing changed" and Vercel cancels the build ("Exit code 0 cancels the build and sets the deployment state to CANCELED", [Vercel's project settings](https://vercel.com/docs/project-configuration/project-settings#ignored-build-step)). A change in `client/` builds as before.
- It applies to pull request previews and to the live website on `main`.
- Old deployments were already kept only briefly: previews, canceled and failed ones 1 day, live ones 1 week.
- **Before this**, Vercel's "Skip deployments" switch was already on but did not help: mobile-only pull requests #212, #217 and #220 still built full website copies. That switch works for repositories set up as one workspace with a root `package.json`, which ours is not.
- **Checked (2026-12-15):** pull request #225 changed only `mobile/`. Its Vercel check, and the one on its merge to `main` (`466e6e4`), both say "Canceled by Ignored Build Step" with a green tick. The mobile-only merges before the change (`c917f88`, `21332e4`) each built a full copy ("Deployment has completed").

## Pros (what we gain)

- Nearly every change is in `mobile/` or `backend/`, so nearly every website build disappears: storage stays low, and nobody waits for a build nobody opens.
- Website changes still get their preview and still go live on `main` as before.
- One setting in Vercel: no new file and no new package.

## Cons and risks (what it costs)

- It looks only at the latest commit. Vercel says so itself: "These commands compare only the latest commit with its parent, so they can miss changes earlier in a multi-commit push." On `main` this is safe, because every pull request is squash-merged into one commit. On a website branch, a push whose last commit does not touch `client/` gets no preview: push a website change, or redeploy in Vercel, to get one.
- A canceled build still counts as a deployment toward Vercel's deployment limits ("Canceled builds are counted as full deployments", same page), although it builds no website copy.
- The setting lives in Vercel, not in this repository, so this record is its only written copy. Whoever changes it in Vercel updates this record in the same week.

## Other options we turned down, and why

- **Vercel's "Skip deployments" switch alone:** it was already on and did not help (above).
- **The same rule written in the website's own files (`vercel.json`):** it would keep the rule in the repository, but `client/` stays reference-only unless the owner asks for a website change.
- **Vercel's paid plan (Pro) for more storage:** a monthly cost for copies nobody opens.
- **Moving the website off Vercel:** a big change for a storage problem; the website stays on Vercel for now ([decision 0035](./0035-aws-only.md)).

## Reconsider when

- A website branch misses a preview it needed. Vercel can then compare with the last successful deployment of that branch (`VERCEL_GIT_PREVIOUS_SHA`, [Vercel's system environment variables](https://vercel.com/docs/environment-variables/system-environment-variables)) instead of the previous commit. Vercel clones only the last 10 commits, so that comparison must be checked before it is relied on.
- The website is edited often again, or the repository becomes one workspace, so Vercel's own switch would work.
- Vercel changes its plans or limits.
