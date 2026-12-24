# Security headers: what the browser may load on our pages

[← back to the guide](./README.md)

**Files:** `next.config.ts` (the list), `tests/e2e/security-headers.spec.ts` (the check)

## What it is

With every page and file, the site also sends a few short instructions to the visitor's browser. The visitor never sees them. They limit the harm if something bad ever got into a page: the browser itself refuses to load it.

| Header | What it tells the browser |
|---|---|
| `Content-Security-Policy` | Load only what is on our list (below). Everything else is refused |
| `X-Content-Type-Options` | Never guess what kind of file something is, so a picture can't be run as code |
| `Referrer-Policy` | When a visitor follows a link to another site, tell that site only our address, not which page they came from |
| `X-Frame-Options` | No other site may show our pages inside its own (a trick used to steal clicks). The policy's `frame-ancestors` says the same to newer browsers |
| `Permissions-Policy` | No page of ours asks for the camera, the microphone or the location |
| `Strict-Transport-Security` | Always use the encrypted address (https). Vercel, our host, sends this one by itself, so it is not in our list |

## What is on the list

Everything comes from our own address: photos, fonts, styles, code and the search list. The only outsider is **Google's "I'm not a robot" box**, with exactly the addresses [Google's own guide](https://developers.google.com/recaptcha/docs/faq) names. Two smaller lines: pictures drawn in the browser (`data:` and `blob:`, for the app page's phones) and a background helper the browser builds for the thank-you confetti (`worker-src blob:`).

## The choice we made: small scripts inside a page stay allowed

A stricter version exists. It gives every script inside a page a secret number that changes on each visit. We did not choose it, because the [Next.js guide](https://nextjs.org/docs/app/guides/content-security-policy) says every page must then be built again for every visitor.

- **What we keep:** every page is made ahead of time and sent from the server nearest to the visitor. That is why the site is fast, and speed counts for Google.
- **What it costs:** if someone managed to write a script straight into one of our pages, the browser would run it. The policy still stops it from loading more code from elsewhere, sending a form to another site or opening a frame to another site.
- **Why that is acceptable here:** the website shows nothing that visitors write, has no sign-in and keeps no member data. What a visitor types in a form goes only into an email, as plain text.
- **Look at it again when** the website gets a sign-in, shows words written by visitors, or Next.js can do this for pages made ahead of time without the word "experimental".

## Good to know

- **Text is never run as code.** The library that checks the forms (Zod) normally tries that to be faster, so `src/lib/contact-schema.ts` tells it not to. The development server on our computers is the only exception, because it needs it.
- **Vercel's comment toolbar** does not load on test versions of the site. It is only a tool for developers, so it is not on the list.

## If you add something from another site

A map, a video player, visitor statistics: the browser will refuse it until its address is on the list in `next.config.ts`. Add only the exact addresses its maker names, in the right line, and never a star (`*`). The test fails when a page needs something the list refuses.
