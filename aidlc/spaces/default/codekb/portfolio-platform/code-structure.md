# Code Structure

## Repository Layout

| Path | Purpose |
|---|---|
| `src/Portfolio.Api` | HTTP host: `Program.cs`, `Endpoints/` (Health, Content, Cv, `IEndpointModule`), `Admin/` (AdminAuthEndpoints, AdminAuthRegistration, AdminCookie, AdminGroupFilters, AdminSessionAuthenticationHandler), `Http/` (middleware, ProblemWriter, PublicJson, RequestEvent, RequestTrace, DatabaseFailure), `RateLimiting/`, `Documentation/`, `Commands/` (seed and reset CLIs run via the api image) |
| `src/Portfolio.Application` | `Configuration/ApiSettings`, `Admin/` (AdminAuthSettings, TurnstileSettings, Identity, Sessions, TwoFactor, Audit), `Errors/`, `Network/` (ClientAddress, TrustedProxies), `RateLimiting/`, `Health/`, `Content/`, `Cv/`, `Revalidation/` |
| `src/Portfolio.Domain` | `Common/` (Entity, IAuditable, ISoftDeletable), `Content/` (Profile, Experience, Skill, Project, Post, SitePage, LocalizedText, rules), `Admin/` (account, session, pending login, TOTP, recovery code, security event) |
| `src/Portfolio.Infrastructure` | `Persistence/` (DbContext, 5 migrations, interceptor, connection string, role inspector, retry), `Admin/` (services, model configuration, registration), `Content/`, `Cv/`, `Logging/`, `Revalidation/` |
| `src/Portfolio.DbTools` | migrator: `BundleRunner`, `DbToolsApp`, `IsolationCheck`, design-time factory |
| `apps/web` | Next.js 16 App Router: `src/app/[locale]/...` (home, projects, cv, privacy, `[...rest]`, error, not-found), `app/api/health`, `app/internal/revalidate`, `components/{layout,pages,markdown}`, `lib/` (api, i18n, seo, config, security-headers, sitemap, locale-path, page-data), `proxy.ts` |
| `apps/admin` | Vite React SPA: `main.tsx`, `App.tsx` (routes), `features/auth`, `features/shell`, `components/{Toast,ui}`, `i18n/`, `theme/`, `lib/` (api, config, browserStorage, cn), `__tests__/{auth,shell,i18n,theme,lib,components,u1,support}` |
| `packages/api-client` | generated `schema.d.ts` from `openapi/portfolio-api.json`, `createPortfolioClient` |
| `packages/design-tokens` | tokens, contrast helper, CSS generator |
| `deploy/` | Dockerfiles, Compose files (prod, e2e, load, baselines), `admin/nginx.conf` (+ e2e), runtime config script, smoke/lighthouse/load/seq helpers, remote `release.sh` (receive, pull, migrate, up, smoke, promote, restore, seed-admin, gen-admin-key...) |
| `scripts/` | PowerShell 7 quality gate (`verify.ps1`), checks, deploy and db helpers, script tests |
| `tests/` | `Portfolio.UnitTests`, `Portfolio.IntegrationTests`, `e2e` (Playwright specs + support), `coverlet.runsettings` |
| `.github/` | workflows (ci, test, deploy, rollback), dependabot, CODEOWNERS, cloudflared install action |
| `extras/odoo-school` | unrelated Odoo CI file kept for reference |

## File Classification

- Endpoint modules: `Endpoints/*.cs`, `Admin/AdminAuthEndpoints.cs`. Middleware: `Http/*Middleware.cs`. Endpoint filter: `AdminRequestFilter`. Ports: `I*.cs` in Application. Adapters: Infrastructure. Entities: Domain. Model configuration: `Infrastructure/<Area>/*ModelConfiguration.cs`. Migrations: `Persistence/Migrations/` (excluded from coverage).
- UI tests live under `src/__tests__/<unit-or-feature>/` (web by Unit: u1, u2, u3, u3-pages; admin by feature: auth, shell, i18n, theme, lib, components).
- Backend tests mirror areas: `Admin/{Application,Domain,Api,Persistence}`, `Api`, `Content`, `PublicSite`, `Persistence`, `DbTools`.
- E2E specs are named `<area>-<unit>-<topic>.spec.ts` (`admin-u4-shell.spec.ts`); helpers in `tests/e2e/support`.

## Code Patterns

- Endpoint module pattern: `IEndpointModule.Map(IEndpointRouteBuilder)`, registered as singletons and mapped in a loop; admin module registered only when the login is enabled (or while generating the OpenAPI document).
- One error writer (`ProblemWriter` / `AdminProblem`) and one error handler middleware; endpoints attach a fixed `RequestEvent` code for the request log.
- Start-up validation records (`ApiSettings.Load`, `AdminAuthSettings.Load`, `TurnstileSettings.Load`) taking a `Func<string,string?>` reader and returning problems that name variables only; secrets are redacted in `ToString`.
- Domain entities with private setters, `Create(...)` factories and validation exceptions; entities derive `Entity` and implement `IAuditable` (and `ISoftDeletable` for posts and projects); known-value string columns guarded by a `...Types.All` list.
- Persistence per area: `ApplyXModel(modelBuilder)` extension called from `OnModelCreating`; snake_case table names set with `ToTable`.
- Security: tokens stored only as hashes; no free text in audit rows; the client address stays in memory.
- Static security header sets per tier; web CSP built per request in `contentSecurityPolicy()` with a nonce.
- Web: feature flags read from the environment at call time (`features()`); navigation list assembled in `navItems(locale)`; pages translate through `translator(locale)`; language is decided by path prefix (`/vi`).
- Admin: pages mounted as routes inside `AdminShell` behind `RequireSession`; strings via `useI18n().t(key)` with keys in `messages.ts` (vi and en must have the same keys); API calls through `authApi`-style wrappers returning discriminated result unions.
- Comments explain "why" in sentences and cite BR/NFR ids; files use file-scoped namespaces and `.editorconfig` style enforced in build.
