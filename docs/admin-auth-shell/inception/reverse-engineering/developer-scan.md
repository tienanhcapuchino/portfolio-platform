## Developer Code Scan Results

### Scan Coverage
- **Analyzed deeply**:
  - `src/Portfolio.Api/` (Program.cs, Endpoints/, Http/, RateLimiting/, Documentation/, appsettings.json, csproj)
  - `src/Portfolio.Application/Configuration/`, `Errors/`, `Network/`, `RateLimiting/`, `Health/`
  - `src/Portfolio.Domain/Common/`, `Content/Project.cs`, `Content/PublishableContent.cs`
  - `src/Portfolio.Infrastructure/Persistence/` (DbContext, registration, connection string, conventions, auditing interceptor, role inspector, migration file names)
  - `src/Portfolio.DbTools/Program.cs`
  - `apps/admin/` (App.tsx, main.tsx, lib/api.ts, lib/config.ts, package.json, vite/vitest config, eslint config, `__tests__/u1/app.test.tsx`, container-files test head, public/config.js)
  - `packages/api-client/` (src/index.ts, package.json, OpenAPI path list)
  - `deploy/docker-compose.yml`, `deploy/docker-compose.e2e.yml`, `deploy/admin.Dockerfile`, `deploy/admin/` (nginx.conf, 40-runtime-config.sh), `deploy/.env.example`
  - `.github/workflows/ci.yml` (full), `test.yml` and `deploy.yml` (heads and structure)
  - `scripts/verify.ps1`, `scripts/lib/coverage.ps1`
  - `Directory.Build.props`, `Directory.Packages.props`, `global.json`, `.nvmrc`, `package.json`, `pnpm-workspace.yaml`, `tests/coverlet.runsettings`, `.gitignore`
  - `apps/web/src/proxy.ts`, `apps/web/package.json`
  - `tests/Portfolio.IntegrationTests/Support/ApiFactory.cs`
- **Skimmed only**:
  - `src/Portfolio.Domain/Content/` other entities, `src/Portfolio.Application/Content|Cv|Revalidation/`, `src/Portfolio.Infrastructure/Content|Cv|Logging|Revalidation/`, `src/Portfolio.Api/Commands/`
  - `apps/web/src/` (pages, components, lib), `packages/design-tokens/`
  - `tests/Portfolio.UnitTests/`, `tests/Portfolio.IntegrationTests/` (file names and structure), `tests/e2e/`
  - `scripts/` (names and verify steps), other `deploy/*` (Dockerfiles, load, smoke, lighthouse, seq), `.github/workflows/rollback.yml`, `.github/actions/`
  - `extras/odoo-school/`, `docs/` (pointers only)
- **Left out**: `node_modules/`, `bin/`, `obj/`, `dist/`, `.next/`, `coverage/`, `TestResults/`, `test-results/`, `pnpm-lock.yaml`, `packages.lock.json` contents, e2e screenshot PNG baselines, font binaries; `.claude/`, `.kiro/`, `.codex/`, `.cursor/`, `.opencode/`, `.aidlc/`, `aidlc/` (AI-DLC install and workspace)

### Packages Found
- Portfolio.Api — .NET web project (Minimal API) — C# — HTTP host, endpoints, middleware, OpenAPI
- Portfolio.Application — class library — C# — settings, error model, ports (interfaces), rate limiter, CV and content mapping
- Portfolio.Domain — class library — C# — content entities and rules (no auth/user entities)
- Portfolio.Infrastructure — class library — C# — EF Core/Npgsql persistence, readers, CV PDF (QuestPDF), logging, revalidation
- Portfolio.DbTools — console (migrator) — C# — EF migration bundle runner and role isolation check
- Portfolio.UnitTests / Portfolio.IntegrationTests — xUnit test projects (Testcontainers PostgreSQL)
- web (`apps/web`) — Next.js 16 app — TypeScript — public bilingual site
- admin (`apps/admin`) — Vite + React 19 SPA — TypeScript — placeholder page only today
- @portfolio/api-client — TS package — typed openapi-fetch client generated from committed OpenAPI JSON
- @portfolio/design-tokens — TS package — tokens and CSS build
- tests/e2e — Playwright package — TypeScript

### Build System
- **Type**: .NET SDK 10.0.404 solution (`Portfolio.slnx`) plus pnpm 12.23 workspace (Node 24.23) ; PowerShell 7 orchestration; Docker Compose
- **Config Files**: `Directory.Build.props`, `Directory.Packages.props` (central package management), `global.json`, `.editorconfig`, `package.json`, `pnpm-workspace.yaml`, `eslint.base.mjs`, `.prettierrc.json`, `tests/coverlet.runsettings`
- **Build Dependencies**: Api -> Application, Infrastructure; Infrastructure -> Application, Domain; DbTools -> Infrastructure; admin/web -> api-client, design-tokens; api-client schema generated from the API build's OpenAPI output (contract check)

### APIs Discovered
- REST Minimal API — `src/Portfolio.Api/Endpoints/` — 10 GET endpoints: 2 health, 6 public content (`/api/public/...`), 2 CV; no write endpoints, no authentication endpoints
- OpenAPI document + Scalar reference — non-production only

### Frameworks & Libraries
- ASP.NET Core / .NET — 10.0.x — web host
- EF Core + Npgsql + EFCore.NamingConventions — 10.0.x — persistence, snake_case
- Serilog (+ Seq sink) — 10.0.0 / 9.2.0 — structured logging
- QuestPDF — 2026.9.2 — CV PDF
- Scalar.AspNetCore — 3.4.1 — API reference page
- React 19.3.1, Vite 8.3.8, Vitest 5.1.2, Next.js 16.4.6, Tailwind 4.3.5, openapi-fetch 0.17.0

### Test Coverage
- **Test Directories**: `tests/Portfolio.UnitTests`, `tests/Portfolio.IntegrationTests`, `apps/*/src/__tests__`, `packages/design-tokens/src/__tests__`, `tests/e2e/specs`, `scripts/tests`
- **Test Frameworks**: xUnit 2.9.3 + Testcontainers, Vitest + Testing Library (+ MSW in web), Playwright, PowerShell script tests, node test files
- **Coverage Config**: present (coverlet cobertura, vitest v8 with lines 80 threshold, `scripts/checks/coverage.ps1` floor 80)

### Code Quality Indicators
- **Linting**: ESLint 9 flat config (`eslint.base.mjs`), Prettier, `dotnet format --verify-no-changes`, `.editorconfig` enforced in build, `TreatWarningsAsErrors=true`
- **CI/CD**: `ci.yml` (path-filtered jobs, `ci-gate`), `test.yml`, `deploy.yml` (manual, environment production), `rollback.yml`, Dependabot, gitleaks config, Trivy ignore
- **Documentation**: README, `deploy/README.md`, rich XML doc comments in C#; docs under `docs/` (Vietnamese)

### Technical Debt Signals
- Admin SPA is a placeholder; `App` takes only `config` and has no router, no auth state, no state libraries.
- `ErrorCodes` already reserves `invalid_credentials`, `account_locked`, `invalid_code`, `session_expired`, `unauthenticated`, `forbidden` (contract C10) but nothing emits them yet.
- `PortfolioDbContext` has no identity/user/session tables; EF migrations contain only `profile`, `projects`, `posts`, `site_pages`, `experiences`, `skills`.
- No authentication/authorization middleware, no CORS, no cookies, no DataProtection in the API pipeline.
- `SecurityHeadersMiddleware` and admin nginx CSP are static (`default-src 'none'` for API; `default-src 'self'` for admin), so any change to cookies, forms or inline script must keep them.

## Handoff Summary
- **Intent-relevant finding**: There is no existing authentication, user, session, CORS or cookie code anywhere (`src/Portfolio.Api/Program.cs` lines 50-122 build the pipeline: SecurityHeaders, RequestSummary, ErrorHandling, Routing, RateLimiter, then only GET endpoint modules). Contract C10 error codes for auth are pre-reserved in `src/Portfolio.Application/Errors/ErrorCodes.cs`. The admin SPA (`apps/admin/src/App.tsx`) is a placeholder reading `window.__CONFIG__.apiUrl` (default `/`, same origin).
- **Risks / follow-up**: (1) `Directory.Build.props` sets `TreatWarningsAsErrors`, `EnforceCodeStyleInBuild`, and `verify.ps1` builds with `-warnaserror` plus `dotnet format --verify-no-changes`. (2) Coverage floor 80% for backend (merged) and per-UI via vitest thresholds; new auth code must be covered. (3) Secrets arrive only through environment (`deploy/.env`, GitHub Environments); new keys (TOTP encryption, cookie/DataProtection keys) need a Compose `environment:` entry and `.env.example` documentation, and Compose must not publish ports. (4) The API container filesystem is `read_only: true` with only `/tmp` tmpfs, so a DataProtection key ring cannot persist to disk without a volume or DB store. (5) The DB role is checked to be unprivileged (`RoleInspector`); migrations must stay backward compatible. (6) Rate-limit policies are config-driven and every `RequireRateLimiting` name must exist in `appsettings.json` or start-up fails. (7) The public tunnel route sends only `/api/public/` and `/health/ready` to the API; admin API route exposure (hostname `portfolio-admin.` under Cloudflare Access) is outside code and lives in docs/runbook.
