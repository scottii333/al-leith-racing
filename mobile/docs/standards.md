# Standards we follow

**In plain words:** we do not invent our own rules for security, quality or documentation. We follow well-known public standards, so any developer, auditor or manager can check our work against something they already know. "We follow" means we use the standard as our checklist. It does **not** mean certified: nobody outside the team has audited the app.

**Rule:** when a new area comes up (payments, privacy, push notifications…), find the matching public standard first, follow it, and add a row here. If we must differ from a standard, write down why in [decisions/](./decisions/README.md).

| Area | Standard, in plain words | How we use it | State |
|---|---|---|---|
| Phone app security | **OWASP MASVS 2.1** and the **OWASP Mobile Top 10**: A public checklist of what a secure mobile app must do | Standard level for everything, stricter level for sign-in and personal data. Not targeting protection against reverse engineering. See [security.md](./security.md). | Partly (sign-in and server built; production not set up) |
| Backend security | **OWASP ASVS** and **API Security Top 10**: The same idea for servers and APIs | Level 2 for the API. Status per item in [backend security](../../backend/docs/security.md). | Partly (sign-in, permissions and input checks built) |
| How we build safely | **NIST SSDF (SP 800-218)**: A government guide to safe software habits: review, test, check dependencies, no secrets | Checks on every change, dependency checks, no secrets in code. See [maintenance.md](./maintenance.md). | Partly |
| Code we depend on | **Lockfile, `npm audit`, Dependabot** (common supply-chain practice): Know exactly which outside code we use and be told when it has a known problem | Locked versions, weekly update proposals, audit before release. See [maintenance.md](./maintenance.md). | Built |
| Accessibility | **WCAG 2.2, level AA**: The international accessibility rulebook | Automatic colour-contrast tests, 44-point touch targets, labels, larger text. See [responsive.md](./responsive.md), [testing.md](./testing.md). | Partly |
| Overall quality | **ISO/IEC 25010**: A list of what "good software" means: secure, reliable, fast, usable, maintainable | Our priority order follows it (security, correctness, speed, usability, readability). See [../CLAUDE.md](../CLAUDE.md). | Built |
| Architecture pictures | **C4 model**: Draw a system at several zoom levels: the whole system, then its parts | `system-overview.md` is the zoomed-out view. See [system-overview.md](./system-overview.md). | Built |
| Architecture documents | **arc42**: A standard outline for architecture documentation | Our docs cover its sections: goals, building blocks, flows, decisions, risks. See [architecture.md](./architecture.md). | Built |
| Big decisions | **Architecture Decision Records (ADR)**: One short page per decision: what, why, pros, cons | One file per decision. See [decisions/](./decisions/README.md). | Built |
| Documentation shape | **Diátaxis**: Keep "how to", "reference" and "why" pages separate | Rules are reference, "what to edit" tables are how-to, decisions are the why. See [README.md](./README.md). | Built |
| Settings and secrets | **The Twelve-Factor App (config)**: Keep settings outside the code, separate for each environment | Per-environment variables, nothing typed in code. See [environments.md](./environments.md). | Partly (production not set up) |
| Cloud setup on AWS | **AWS Well-Architected Framework**: AWS's own checklist for secure, reliable, cost-aware setups | Review the API's hosting against its pillars before launch. See [environments.md](./environments.md). | Planned |
| Version numbers | **Semantic Versioning 2.0**: Version numbers that tell you how big a change is | `version` in `app.json`. See [releasing.md](./releasing.md). | Planned |
| Privacy | **GDPR and local data-protection laws** where users live: Rules for collecting and keeping personal data | Collect only what a feature needs. **Claude checks the policy before launch; no lawyer is asked** (owner, 2026-12-26). See [security.md](./security.md). | Partly: data is collected ([privacy-facts.md](./privacy-facts.md)); Claude's check still to do |
| Store rules | **Apple App Store Review Guidelines**, **Google Play policies**: What the stores require | Checklist before every release. See [releasing.md](./releasing.md). | Planned |
| Code quality | **TypeScript strict, ESLint, Prettier**: Strict typing, automatic rule checks, one formatting style | Run on every change. See [conventions.md](./conventions.md). | Built |
| Testing | **Test pyramid**: Many small fast tests, fewer slow end-to-end ones | Jest for logic, Maestro for screens. See [testing.md](./testing.md). | Built (Maestro flows pass, 2026-12-19) |

## Not adopted yet (need your approval)

- **Conventional Commits** (a fixed format for commit messages) and **Keep a Changelog** (a readable list of changes per release). The repository currently uses short "Mobile: …" messages.
- **ISO/IEC 27001** (company-level information security management). That is an organisation decision, not an app setting.
