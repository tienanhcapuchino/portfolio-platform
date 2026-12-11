## Developer Code Scan Results

### Scan Coverage
- **Analyzed deeply**:
  - `src/` (Portfolio.Api Program/Admin/Endpoints/Http/RateLimiting, Application Admin/Errors/Network/Configuration, Domain Admin/Common, Infrastructure Admin/Persistence, DbTools listing)
  - `apps/admin/src/` (App, shell, auth, i18n, lib, tests listing)
  - `apps/web/src/` (proxy, security-headers, config flags, layout, header/dock/footer, sitemap, locale-path, api-fetch)
  - `packages/api-client/` (src/index.ts, package.json)
  - `deploy/` (docker-compose.yml, e2e compose, admin nginx.conf, README sections on admin/tunnel routes)
  - `tests/` (layout and harness: ApiFactory, AdminApiHost, e2e support/turnstile)
- **Skimmed only**: `src/Portfolio.Infrastructure/Content/`, `Cv/`, `Revalidation/`, `Logging/`; `apps/web/src/__tests__`; `tests/Portfolio.UnitTests` content/CV tests; `packages/api-client/src/schema.d.ts` (generated); `deploy/remote/release.sh` (command list only), Dockerfiles, load/lighthouse/smoke helpers.
- **Left out**: `bin/`, `obj/` beside the .csproj files, `node_modules/`, `.next/`, `dist/`, `test-results/`, harness dirs (`.claude`, `aidlc`), `scripts/`, `.github/`, `docs/`, `extras/odoo-school/`.

### Packages Found
- Portfolio.Api — ASP.NET Core Minimal API host — C# — endpoints, middleware, rate limits, admin auth endpoints, CLI commands (seed-sample, seed-cv, seed-admin, reset-admin-2fa)
- Portfolio.Application — ports, settings, error model, admin auth rules — C#
- Portfolio.Domain — entities (content + admin) — C#
- Portfolio.Infrastructure — EF Core/Npgsql, admin identity/sessions/audit, Turnstile verifier — C#
- Portfolio.DbTools — migrator — C#
- apps/web — Next.js 16 public site — TypeScript
- apps/admin — Vite + React 19 SPA with react-router 8 — TypeScript
- packages/api-client, packages/design-tokens — TypeScript

### Build System
- **Type**: dotnet (central package management, lock files) + pnpm workspace
- **Config Files**: `Directory.Build.props`, `Directory.Packages.props`, `package.json`, `deploy/*.Dockerfile`
- **Build Dependencies**: Api -> Application, Infrastructure; Infrastructure -> Application, Domain; OpenAPI generated at build into `packages/api-client/openapi/portfolio-api.json`, then `openapi-typescript` -> `schema.d.ts`

### APIs Discovered
- Public REST (all GET today) — `src/Portfolio.Api/Endpoints/` — health x2, content x6, cv x2. No public POST exists yet.
- Admin REST `/api/admin/auth/*` — `Admin/AdminAuthEndpoints.cs` — 7 endpoints (login, 2fa verify, 2fa setup start/confirm/complete, logout, session). Mapped only when `AdminAuth:Enabled`. Group guarded by `AdminOnly` policy + `AdminRequestFilter` (X-Portfolio-Admin: 1 header, Origin match, 4 KB default body limit via `AdminBodyLimit` metadata, no-store). Anonymous endpoints opt out with `AllowAnonymous`.
- Internal: web `/api/health`, `/internal/revalidate`; admin nginx `/healthz`, `/config.js`.

### Frameworks & Libraries
- ASP.NET Core 10, EF Core 10 + Npgsql + EFCore.NamingConventions, Serilog, QuestPDF; no hosted service / background job library in use.
- Next.js 16, React 19; admin: react-router 8.5.3, qrcode-generator, tailwind-merge, clsx, Tailwind 4, Vite 8.
- openapi-fetch / openapi-typescript.

### Test Coverage
- **Test Directories**: `tests/Portfolio.UnitTests` (Admin/, Configuration, Content, Errors, Network, RateLimiting, ...), `tests/Portfolio.IntegrationTests` (Admin/Api, Admin/Persistence, Api, Content, Persistence, DbTools, PublicSite; Support/ApiFactory, PostgresFixture), `tests/e2e/specs` (admin-u1..u4, u1-u3 public), `apps/admin/src/__tests__/{auth,shell,i18n,theme,lib,components,u1}`, `apps/web/src/__tests__/{u1,u2,u3,u3-pages}`.
- **Test Frameworks**: xUnit + Testcontainers, Vitest + RTL + MSW, Playwright.
- **Coverage Config**: present (coverlet, vitest v8 80% lines, scripts/checks/coverage.ps1).

### Code Quality Indicators
- **Linting**: `.editorconfig` + `-warnaserror` + `dotnet format`; ESLint 9 flat + Prettier; admin has a lint-rules test.
- **CI/CD**: referenced only (workflows not scanned this run).
- **Documentation**: XML/inline comments with BR/NFR ids; Vietnamese docs.

### Technical Debt Signals
- No scheduler for retention: the only cleanup is `IAdminSessions.PurgeExpiredAsync`, called opportunistically from the logout/login path (`AdminAuthEndpoints.cs:510`); no `BackgroundService`/`IHostedService` anywhere in `src/`.
- `SecurityEvent` has no free text by design (type, time, account id); contact messages need a new table with free text and PII.
- Web CSP (`apps/web/src/lib/security-headers.ts`) has no Turnstile origin (`script-src`, `frame-src`) while admin nginx CSP already does.
- `ErrorCodes.All` is asserted by tests; adding codes is additive.

## Handoff Summary
- **Intent-relevant finding**: Almost all U8 plumbing is half there. (1) Web already has `features().contact` (`FEATURE_CONTACT`, plumbed in `deploy/docker-compose.yml:109`), a `contact` dock icon/nav entry (`SiteHeader.navItems`), a hero CTA to `/contact` (`HomeSections.tsx:65`) and i18n keys `nav.contact`, `home.hero.contact`, but there is NO `/contact` page and `sitemapEntries` omits it. (2) Admin sidebar already lists `nav.messages` as a dimmed `SIDEBAR_ITEMS` entry (`Sidebar.tsx`); `App.tsx` has only `/login` and `/` routes; pages go inside `AdminShell`. (3) Turnstile server verification exists: `ITurnstileVerifier` (Application) / `TurnstileVerifier` (Infrastructure, 5 s timeout, 20 concurrent, `TurnstileResult` Passed/Rejected/Unavailable) with `TurnstileSettings` (`Turnstile__*` env, test keys only in E2E/Testing), registered in `AdminRegistration.AddPortfolioAdminAuth`; `TurnstileSettings.Load` enforces keys only while admin login is enabled, so a public contact form needs its own enable condition. Error code `turnstile_failed` and `rate_limited` exist. (4) Rate limiting: named policies in `appsettings.json` (`public-read`, `cv-download`, `admin-login`), `.RequireRateLimiting(name)`, start-up fails for an unconfigured name; partition key uses `ClientAddress.Resolve` (CF-Connecting-IP only from trusted proxies). (5) Client IP hashing: no existing IP-hash helper; the patterns to reuse are `SessionToken.Hash` (SHA-256 hex) and `RecoveryCodeHasher` (HKDF-derived HMAC key from `AdminAuth:EncryptionKey`, info string); logs must never carry addresses. (6) EF: entities derive `Entity` (GUID v7) + `IAuditable`; model config in `Infrastructure/<Area>/*ModelConfiguration` applied from `PortfolioDbContext.OnModelCreating`; migrations under `Persistence/Migrations` (5 so far, latest `20261210064446_AddLockoutAndSecurityEvents`); `AuditingInterceptor` stamps timestamps. (7) Contract: endpoint metadata (`WithName`, `Produces`) -> build-time OpenAPI -> `packages/api-client` types; `/api/public/*` is routed by tunnel directly to api (so POST is possible without web changes), e2e uses `PROXY_PUBLIC_API=1`.
- **Risks / follow-up**:
  - Public POST is new: there is no CSRF/Origin filter for public endpoints (`AdminRequestFilter` is admin-only), no body-size limit for public endpoints, and API CSP is `default-src 'none'`; web CSP (`form-action 'self'`, `connect-src 'self'`) must add `https://challenges.cloudflare.com` to `script-src`/`frame-src`, and `proxy.ts` is the single place.
  - No background job infrastructure: 6-month auto-delete requires a new hosted service or an opportunistic purge (existing precedent is opportunistic); API image is read-only, DB role is unprivileged (`RoleInspector`), migrations must be backward-compatible.
  - Admin inbox endpoints go under `/api/admin` (group already requires `AdminOnly` + CSRF filter; tunnel route 4 `^/api/admin/` already forwards); admin CSP already allows Turnstile; admin i18n is hand-written vi/en dictionaries (`messages.ts`) with a key-parity test (`u4-messages.test.ts`).
  - Coverage floors: 80% all, 90% for login modules; new code must satisfy `-warnaserror`; ErrorCodes list is a test-asserted contract.
  - The prior store (2026-12-09) is stale: it says no auth/cookies/write endpoints exist, admin is a placeholder, and Turnstile is "planned"; all are now false (U1-U4 admin auth shipped, 5 migrations, 7 admin endpoints).
