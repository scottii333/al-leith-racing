# 0096 — The photo and video bucket is written as code

**State:** Accepted (lead's choice, 2026-12-20; the owner reads the code in the pull request and presses every deploy button)   **Date:** 2026-12-20

**In plain words:** the private S3 bucket the owner made by hand for update, horse and member photos and videos ([0085](./0085-updates-with-photos-videos-and-a-feeling.md) and [0089](./0089-horse-and-profile-photos.md)) is now also written as code in `infra/` (the `media` stack), so preview and production get the same locks. Nothing is deployed by this decision.

## What we decided

- **One private bucket per place**, named `alr-<place>-media-<account number>`: all public access blocked, encrypted by S3 itself, plain HTTP and TLS older than 1.2 refused, files owned by the account only, half-sent uploads removed after one day. This is the hand-made bucket, plus the TLS rule.
- **Production only:** versioning is on and old copies are dropped after 14 days (30 until [0122](./0122-nightly-clean-up.md)), and the bucket is kept if its stack is deleted. Preview and development can be deleted (CloudFormation refuses while files are inside, so nothing is lost by accident).
- **Access logs** go to a second private bucket (`...-media-logs-...`) and are deleted after 90 days. They show who asked for which file, which helps when a link leaks.
- **No CloudFront for files yet.** Our server hands the phone short-lived S3 links directly (`backend/src/storage/media-storage.ts`: 15 minutes to upload, one hour to watch), so a CloudFront in front would add cost and a second way to sign links for no gain today. It can be added later (CloudFront with Origin Access Control) without changing the bucket's locks.
- **No CORS:** a phone app is not a browser.
- **No keys and no users:** the server reaches the bucket with its task role, never an access key. That role belongs to the later `api` stack. It may read, write and delete in `updates/`, `horses/` and `profiles/`, and read and write (never delete) in `content/trainers/`, `content/wins/` and `content/wins-news/`, the public photos the admin manages (fixed 2026-12-20: the first version left `content/` out, so every public photo would have failed on AWS). A test reads the backend's folders and fails if the role and the code disagree.

## Cost, in plain words

- **Media bucket:** pennies per stored gigabyte a month and per thousand requests; nothing when empty. Versioning in production keeps replaced or removed files for one more month at most.
- **Log bucket:** cents a month at our size.

## Pros

- The same locks in every place; tests fail if one is loosened (public access, TLS, a CORS rule, an access key).
- Production cannot lose photos by a slip: kept on delete, and a replaced or removed file can be recovered for 14 days.

## Cons and risks

- The bucket's name contains the account number, so it cannot be moved between accounts; files are copied, not moved.
- A long video on a weak signal is slower than through CloudFront, because the phone talks to S3 in its own region. Fine for the first release.
- Versioning means a removed photo still exists for 14 days. The privacy policy and the account deletion step (#205) must say so and, when deletion is promised, remove old versions too.

## Other options we turned down, and why

- **KMS keys on the bucket:** about a dollar a month per key for no gain over S3's own encryption at this size.
- **CloudFront in front now:** see above; cost and a second signing method before it is needed.
- **Versioning in preview:** extra cost and clutter on fake data.

## Reconsider when

- Watching videos is slow for members far from the region: then CloudFront with signed links is worth its cost.
- The owner promises a deletion time for removed photos that is shorter than 30 days.
