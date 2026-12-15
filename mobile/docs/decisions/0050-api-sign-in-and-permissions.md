# 0050 — How our API checks who is asking and what they may do

**State:** Accepted (approved by the project owner, 2026-12-08). Built in `backend/src/auth/` and each feature's `*.policy.ts`; the Cognito pass check built 2026-12-15. **Date:** 2026-12-08

**In plain words:** every address of our API (except the health checks) must know who is asking and whether that person may do this. We use the NestJS team's own two packages for it: one checks the sign-in pass, the other checks the permission. Since 2026-12-15 the server checks each pass against our Cognito account list; a pass it cannot prove is refused, so nothing is ever open by mistake.

## What we decided

| Piece | Choice | Why |
|---|---|---|
| Sign-in check | **`@nestjs/authentication` 1.0.0** (exact version) with our own `BearerTokenProvider` | Made by the NestJS team ([authentication](https://docs.nestjs.com/security/authentication)). Every address is closed by default; only `@Public()` opens one (the health checks). |
| Permission check | **`@nestjs/authorization` 1.0.0** (exact version), one `*.policy.ts` per feature | An address that declares no permission is refused by default (OWASP API5). The rules from [spec.md](../spec.md) and [database.md](../database.md), section 4, are written once in the policy and tested. |
| Who the person is | Loaded from our `profiles` table on every request, from the Cognito account id in the pass | A role change or a removed account counts at once (R12). The role is never read from the pass itself. |
| The pass check (built 2026-12-15) | `CognitoPassCheck` in `src/auth/token-verifier.ts`, using the package's own `JwtVerifier` with Cognito's public keys. It accepts only an access pass, signed RS256 by our pool (`iss`), for our app (`client_id`), not run out (30 seconds' leeway for clocks). Every refusal gives the same answer (401); a Cognito outage is a server error (500), so the app does not throw its pass away. | No new package: the JWT check is already part of `@nestjs/authentication`. The public keys are kept for 10 minutes and fetched again when Cognito changes them. Settings `COGNITO_USER_POOL_ID` and `COGNITO_CLIENT_ID` (public values); the server does not start without them. |
| In the tests | The full-server tests use a stand-in that takes the account id as the pass; everything after it is the real code. The pass check has its own tests with keys made in the test, so no test calls AWS. | Before 2026-12-15, `SignInNotSetUp` refused every pass. |

## Pros
- Less security code of our own: the hard parts (the guard, the order of checks, 401 or 403) come from the framework's makers.
- Closed by default twice: no sign-in means 401, no declared permission means 403.
- Permission rules sit in one small file per feature and are tested without a server.

## Cons and risks
- Both packages are new (1.0.0, December 2026). Exact versions are pinned and Dependabot proposes updates.
- Until the phone app signs in with Cognito and each profile is linked to its Cognito account (issue #128), the app cannot use these addresses; it keeps its sample data.
- A pass stays valid until it runs out, even after signing out: 15 minutes since 2026-12-15 (the owner shortened it from Cognito's 1 hour, [aws-setup.md](../aws-setup.md)). A removed account is refused at once by the database check.
- The Cognito-specific checks (`token_use`, `client_id`) are our own two lines, with tests, because the package does not know Cognito.

## Other options we turned down
- **Our own guard:** no package, but security code we would write, test and maintain alone.
- **Passport with `@nestjs/passport`:** the older common way; more pieces, and the NestJS skills now point to the first-party packages.
- **Reading the role from the pass:** faster, but a changed role would last until the pass expires.
- **`aws-jwt-verify` 5.2.1 (AWS, 2026-06-05) for the pass check:** knows Cognito's checks itself, but is one more package for what `@nestjs/authentication` already does (owner's choice, 2026-12-15).

## Reconsider when
The packages change their main rules in a major version, or Cognito changes the shape of its passes.
