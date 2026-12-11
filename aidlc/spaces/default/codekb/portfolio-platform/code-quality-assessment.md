# Code Quality Assessment

## Test Coverage

- Backend: 2 xUnit projects. Unit tests for settings (API, admin auth, lockout, Turnstile), errors, network, rate limiter, content rules, CV, password hashing, TOTP, session token, account/session/pending-login domain rules. Integration tests with Testcontainers PostgreSQL for API, admin login/2FA/lockout/Turnstile flows (`AdminApiHost`, `FakeTurnstileVerifier`), persistence, migrations, DbTools, content and CV. Coverage via coverlet (cobertura, migrations excluded), merged line-by-line, floor 80% enforced by `scripts/checks/coverage.ps1`; login modules target 90%.
- UI: Vitest with v8 coverage, lines threshold 80. Admin has about 20 test files covering auth screens (login, two-factor, setup, lockout, session, recheck, Turnstile), shell, i18n (including `u4-messages.test.ts` key parity), theme, toast, config, browser storage, a lint-rules test and container-file tests. Web has many tests under u1, u2, u3, u3-pages (headers, proxy, components, pages, revalidation).
- E2E: Playwright specs for skeleton, public u1-u3 and admin u1-u4 (password login, setup, 2FA, lockout x3, recovery notice, session, shell, Turnstile) against the deployable images; screenshots and axe. Turnstile in E2E uses Cloudflare's published always-pass keys and the real `siteverify`.
- Areas a contact-form change touches and their current coverage: rate limiting (`AnchoredFixedWindowLimiterTests`, `RateLimitHeaderAndDocsTests`), error mapping (`ProblemDocumentTests`, `ErrorAndLogTests`), Turnstile (`TurnstileVerifierTests`, `TurnstileSettingsTests`, `TurnstileLoginApiTests`), persistence conventions (`ModelConventionTests`, `MigrationTests`, `DataAccessTests`), admin shell and navigation (`shell.test.tsx`, `u4-shell.test.tsx`), web dock/hero/pages (`dock.test.tsx`, `hero.test.tsx`, `pages.test.tsx`, `components.test.tsx`). Nothing tests a public POST, a message table, a retention purge, a web form or the web CSP with Turnstile.

## Linting and Static Analysis

`TreatWarningsAsErrors=true` and `EnforceCodeStyleInBuild=true` in `Directory.Build.props`; every build runs `-warnaserror`; `dotnet format --verify-no-changes`; ESLint 9 flat config with react-hooks for admin and web; Prettier check; `tsc` typecheck; compose-rules check forbids published ports; gitleaks/secret scan.

## CI/CD

`ci.yml` on PRs to main with path filters (backend, web, admin, contract) and a single `ci-gate` required check; no tests in ci.yml by design. `test.yml` (manual or called) runs `verify.ps1`, builds images once, Trivy, E2E, axe, Lighthouse, smoke, then optional publish. `deploy.yml` manual with environment `production`; `rollback.yml` manual. (Workflows referenced from docs and deploy; not re-read in this run.)

## Documentation

README, `deploy/README.md` (admin login variables, tunnel route table, Turnstile), thorough XML/inline comments citing design ids (PS, SD, C1, C10, BR, NFR) whose definitions live in docs, Vietnamese docs under `docs/`.

## Technical Debt and Risks for the active intent (contact form)

- No retention machinery: the only cleanup is `PurgeExpiredAsync` on admin sessions, run opportunistically from an auth request. There is no `BackgroundService`/`IHostedService`; the 6-month auto-delete needs a new scheduled mechanism (hosted service or equivalent), and because the API container is read-only and the DB role unprivileged, it must use ordinary DML on a table the role owns.
- No public write endpoint and therefore no public CSRF/Origin guard, body limit or input validation convention outside the admin group; `AdminRequestFilter` is admin-only. API CSP `default-src 'none'` is fine for JSON.
- Rate limiting: a new named policy must be declared in `appsettings.json` (start-up fails otherwise); `Subjects: TrustedProxyOnly` policies skip limiting when the request does not come through a trusted proxy.
- Turnstile verifier exists but its settings gate (`TurnstileSettings.Load`) only requires keys while the admin login is enabled and is registered under `AddPortfolioAdminAuth`; the contact form must reuse `ITurnstileVerifier` and decide how the public path is enabled/validated without coupling to `AdminAuth__Enabled`.
- Web CSP does not allow the Turnstile script or frame; one change in `security-headers.ts` (with its `headers.test.ts`) and the web `proxy.ts` is needed. The admin nginx CSP already allows it.
- Hashing an IP: no helper exists; reuse patterns are SHA-256 hex (`SessionToken.Hash`) and HKDF-derived HMAC (`RecoveryCodeHasher`) keyed from `AdminAuth__EncryptionKey`, which exists only while the admin login is enabled. A plain unsalted hash of an IPv4 is reversible by brute force, so a keyed or salted hash and a separate secret decision are needed.
- Log hygiene: logs and audit rows must not hold addresses, message text, emails or tokens (NFR1.27, NFR2.12); `SecurityEvent` is deliberately free-text-free and cannot hold messages.
- Admin has a dimmed Messages sidebar item and no data-list/table pattern or pagination component yet; the router has only `/login` and `/`.
- DB role isolation checks (`RoleInspector`, `IsolationCheck`) and the backward-compatible migration rule constrain schema changes; migrations are excluded from coverage. Rollback to an older SHA must still run on the new schema.
- Coverage floor 80% applies to new code; `-warnaserror` turns analyzer warnings (nullable, CA, style) into build failures; `ErrorCodes.All` and the committed OpenAPI/`schema.d.ts` are test/CI-checked contracts.
- Public tunnel routes forward `/api/public/` and `/health/ready` to the api and `/api/admin/` (admin host) to the api; both new surfaces fit existing routes, so no Cloudflare route change is expected.
