# 0050 — How our API checks who is asking and what they may do

**State:** Accepted (approved by the project owner, 2026-12-08). Built in `backend/src/auth/` and each feature's `*.policy.ts`. **Date:** 2026-12-08

**In plain words:** every address of our API (except the health checks) must know who is asking and whether that person may do this. We use the NestJS team's own two packages for it: one checks the sign-in pass, the other checks the permission. Until Cognito exists, the server refuses every pass, so nothing is ever open by mistake.

## What we decided

| Piece | Choice | Why |
|---|---|---|
| Sign-in check | **`@nestjs/authentication` 1.0.0** (exact version) with our own `BearerTokenProvider` | Made by the NestJS team ([authentication](https://docs.nestjs.com/security/authentication)). Every address is closed by default; only `@Public()` opens one (the health checks). |
| Permission check | **`@nestjs/authorization` 1.0.0** (exact version), one `*.policy.ts` per feature | An address that declares no permission is refused by default (OWASP API5). The rules from [spec.md](../spec.md) and [database.md](../database.md), section 4, are written once in the policy and tested. |
| Who the person is | Loaded from our `profiles` table on every request, from the Cognito account id in the pass | A role change or a removed account counts at once (R12). The role is never read from the pass itself. |
| Until Cognito exists | `SignInNotSetUp` refuses every pass (401) | Safe by default. Tests use a stand-in that takes the account id as the pass; everything after it is the real code. |
| When Cognito arrives | Replace `SignInNotSetUp` with a check of Cognito's signed passes (the package's JWT check with Cognito's public keys) | One file changes; addresses, permissions and tests stay. |

## Pros
- Less security code of our own: the hard parts (the guard, the order of checks, 401 or 403) come from the framework's makers.
- Closed by default twice: no sign-in means 401, no declared permission means 403.
- Permission rules sit in one small file per feature and are tested without a server.

## Cons and risks
- Both packages are new (1.0.0, December 2026). Exact versions are pinned and Dependabot proposes updates.
- Until Cognito is set up, the phone app cannot use these addresses; it keeps its sample data.

## Other options we turned down
- **Our own guard:** no package, but security code we would write, test and maintain alone.
- **Passport with `@nestjs/passport`:** the older common way; more pieces, and the NestJS skills now point to the first-party packages.
- **Reading the role from the pass:** faster, but a changed role would last until the pass expires.

## Reconsider when
Cognito is set up (replace `SignInNotSetUp`), or the packages change their main rules in a major version.
