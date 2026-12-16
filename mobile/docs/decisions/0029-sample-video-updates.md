# 0029 — Sample video updates from free, licensed stock clips

**State:** Replaced (2026-12-16): the feed reads trainers' real updates from our server (issue #156), so the app's sample updates and their clip list (`src/lib/data/sample-videos.ts`) are removed. The same six free Mixkit clips live on as the development test updates on our server (`backend/src/updates/sample-clips.ts`). Accepted (asked for by the owner, 2026-11-09)   **Date:** 2026-11-09

**In plain words:** trainers' updates are videos only. Until trainers post their own, every trainer on the team shows two sample updates, each about one of their own horses, with a free stock video of horses at a stable. Each sample says "Sample video" on it and in its words, so nobody thinks the clip shows our horse.

## What we decided

- **Updates are videos only.** The old sample posts (photos of real wins) are gone from Updates. A profile's Updates squares show a play mark.
- **Every trainer gets sample updates:** two each (one per horse, from the owner's horse lists), so all 14 trainers have something to show, not only the 6 with wins on record. Trainers take turns in the feed.
- **The clips:** six clips from Mixkit (`src/lib/data/sample-videos.ts`): a groom adjusting a bridle, horses being prepared in a stable, a rider getting ready. Every one is under the **Mixkit Stock Video Free License** (commercial use allowed, no credit needed), checked on each clip's page on 2026-11-09.
- **Clips under Mixkit's Restricted License are never used.** Mixkit describes that licence as personal, non-commercial use only, which does not fit a company's app. The first six horse clips found were all Restricted, so they were turned down.
- **Streamed, not packed into the app:** each clip is 4 to 8 MB, so the app plays it from Mixkit's file service instead of carrying about 35 MB. Only the clip on screen plays ([0026](./0026-videos-in-posts.md)).
- **Honest words:** a sample has no date (it says "Sample video" where the date would be), a "Sample video" label on the clip, and the words "Sample video, not of this horse." (shortened on 2026-12-15).

## Pros (what we gain)

- Every trainer's Updates looks like the finished product, with real horse names, and nothing false is claimed.
- No cost and no credit line needed, and the app stays small.

## Cons and risks (what it costs)

- The sample clips need the internet, and Mixkit's address could change. They are samples only; trainers' own videos will come from our server.
- The clips show stable life, not racing: Mixkit's free-licence horse clips are stable scenes, and its racing clips are Restricted.
- Licences can change. Check each clip's page again before any public release that still shows samples.

## Other options we turned down, and why

- **Mixkit's racing clips:** Restricted License, personal use only.
- **Pexels:** its site refused automatic checks, so the licence and files could not be verified here.
- **Packing the clips into the app:** about 35 MB more to download for something temporary.
- **No samples:** the owner asked for sample videos for every trainer.

## Reconsider when

Trainers can post their own videos through our server (then the samples are removed), or Mixkit changes a clip's licence or address.
