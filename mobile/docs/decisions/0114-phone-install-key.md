# 0114: Each install proves itself with its own key for push messages

- **Status:** Accepted (server and app built 2026-12-23).
- **Date:** 2026-12-23

## Context

A phone is known to our server by its push address. Two gaps came from that (GitHub issue #557):

- If someone signed out with no internet, or the server ended their session, the phone stayed linked to them and kept getting their push messages.
- Any signed-in member who knew another phone's push address could take that phone over.

## Decision

Each install of the app makes a random 64-character key, keeps it on the phone and sends it with `POST /devices` and `POST /devices/unregister`. The server stores only its hash.

- A phone that has a key is changed or forgotten only with that key, or by the member it is linked to.
- With the key, the app can unlink itself without a sign-in pass.
- A phone with no key yet keeps the old rule, so the app already installed keeps working. It gets a key the first time a newer app registers it.
- A wrong key changes nothing and gets the same answer as a right one, so the address list cannot be probed.

In the app (`src/lib/api/install-key.ts`) the key is kept in the phone's secure storage and is not copied by a backup. The app registers as a visitor only when it is sure nobody is signed in, so a member whose sign-in is still loading is never unlinked. It tries again each time it comes back on screen, which is how a sign-out made with no internet reaches the server.

## Good and bad

- Good: no new sign-in step and nothing for people to do.
- Bad: if an install loses its key but keeps the same push address, only the member already linked can take it back; anyone else on that phone gets no push messages until the address changes.

- Bad, until the old rule is removed: a phone with no key yet can still be taken by a signed-in member who knows its push address, and the key they send then keeps the real phone out. Only test phones have no key today.

## Other options we turned down, and why

- Require a sign-in to forget a phone: the phone that needs it has just lost its sign-in.
- Retry the sign-out later: it cannot work once the session is gone.
- Require the key at once: the installed app would stop registering.

## Reconsider when

Before the public release: once the test phones run an app that sends a key, delete the rows without one and make the key required, so no phone in production is ever without one.
