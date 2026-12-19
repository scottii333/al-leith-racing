# 0008 — Live things use realtime

**State:** Accepted. **The provider is replaced by [0035](./0035-aws-only.md)** (2026-11-12): live updates come from AWS AppSync Events instead of Supabase Realtime. The rule (live things are live) stays.   **Date:** 2026-11-05

**In plain words:** when something changes while people are looking at the app (for example a race result), the screen should update by itself, instantly, without anyone pulling to refresh. Things that almost never change (a horse's profile) are simply loaded when needed.

## What we decided
Use **realtime** (a live connection to the backend) for events that change while people watch: live race results and status, notifications inbox, and anything several people see change together. Use normal requests with caching for static facts and history. Realtime goes through one door, `src/lib/realtime/`, so screens never know which provider sends it. Supabase Realtime is the first provider and also runs in the local Docker copy.

## Pros
- People see results the moment they happen; the app feels alive.
- No wasteful "ask again every few seconds" (polling) that drains battery and data.
- The database's row-level security rules still decide who may receive what.
- Works the same on the local practice copy.

## Cons and risks
- A live connection must be managed: connect only while a screen needs it, disconnect when the app goes to the background, and reconnect after a lost signal.
- When the app returns from the background it must reload the latest data, because events were missed.
- There are limits on connections and messages that cost money at scale.
- More states to test (connected, reconnecting, offline).

## Other options we turned down
- **Polling everything:** simple, but slow and wasteful.
- **Realtime for everything:** more connections and cost for data that never changes.
- **Push notifications instead of realtime:** push is for when the app is closed. Realtime is for when it is open. We will likely use both (see the notes on push in [system-overview](../system-overview.md) once it is planned).

## Reconsider when
Connection limits or cost become a problem, or a feature needs two-way live features (chat, live presence) that need a different design.

## Update 2026-12-19: notifications before AppSync Events
AppSync Events is not built yet, so the bell's number and the Notifications list use no live connection and no timer. They are asked again when the app returns to the front, when the bell's screen comes into view and on a pull down. What changes when realtime arrives is listed in [posts-notifications-settings](../posts-notifications-settings.md), "The bell's number and live updates".
