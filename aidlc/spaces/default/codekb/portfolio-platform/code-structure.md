# Code Structure

## Repository Layout

| Path | Purpose |
|---|---|
| `src/Portfolio.Api` | HTTP host: `Program.cs`, `Endpoints/` (Health, Content, Cv, Contact, Inbox, `IEndpointModule`), `Admin/` (AdminAuthEndpoints, AdminAuthRegistration, AdminCookie, AdminGroupFilters, AdminSessionAuthenticationHandler), `Http/` (middleware incl. `SecurityHeadersMiddleware`, ProblemWriter, PublicJson, RequestEvent, RequestTrace, DatabaseFailure), `RateLimiting/`, `Documentation/`, `Commands/` (seed and reset CLIs run via the api image) |
| `src/Portfolio.Application` | `Configuration/ApiSettings`, `Admin/` (AdminAuthSettings, TurnstileSettings, Identity, Sessions, TwoFactor, Audit), `Contact/`, `Errors/`, `Network/` (ClientAddress, TrustedProxies), `RateLimiting/`, `Health/`, `Content/` (`IPublicContentReader`, `PublicContentMapper`, `PublicResponses`), `Cv/`, `Revalidation/` (`RevalidationTags`) |
| `src/Portfolio.Domain` | `Common/` (Entity, IAuditable, ISoftDeletable), `Content/` (Profile, Experience, Skill, Project, Post, SitePage, LocalizedText, rules), `Admin/` (account, session, pending login, TOTP, recovery code, security event) |
| `src/Portfolio.Infrastructure` | `Persistence/` (DbContext, `ModelConventions`, 7 migrations, interceptor, connection string, role inspector, retry), `Admin/` (services, model configuration, `AdminRegistration`), `Contact/` (`ContactModelConfiguration`, `ContactRegistration`), `Content/` (`ContentModelConfiguration`, `PublicContentReader`), `Cv/`, `Logging/`, `Revalidation/` |
| `src/Portfolio.DbTools` | migrator: `BundleRunner`, `DbToolsApp`, `IsolationCheck`, design-time factory (`dotnet ef` entry) |
| `apps/web` | Next.js 16 App Router: `src/app/[locale]/...` (home, projects, `projects/[slug]`, cv, privacy, `[...rest]`, error, not-found), `app/api/health`, `app/internal/revalidate`, `components/{layout,pages,markdown}` (`pages/MediaPlaceholder.tsx`, `pages/ProjectCard.tsx`), `lib/` (api, i18n, seo, config, security-headers, sitemap, locale-path, page-data), `proxy.ts`, `next.config.mjs` (no `images.remotePatterns`) |
| `apps/admin` | Vite React SPA: `main.tsx`, `App.tsx` (routes), `features/auth`, `features/shell` (`Sidebar.tsx`), `features/messages` (Provider, List, Detail, `DeleteMessageDialog`, `messagesApi.ts`), `components/{Toast,ui}` (only button, input, label), `i18n/messages.ts`, `theme/`, `lib/` (api, config, browserStorage, cn), `__tests__/{auth,shell,inbox,i18n,theme,lib,components,support,...}` |
| `packages/api-client` | generated `schema.d.ts` from `openapi/portfolio-api.json`, `createPortfolioClient` (openapi-fetch 0.17.0) |
| `packages/design-tokens` | tokens, contrast helper, CSS generator |
| `deploy/` | Dockerfiles, Compose files (prod, e2e, load, baselines), `admin/nginx.conf` (+ e2e), runtime config script, smoke/lighthouse/load/seq helpers (`seq/init-retention.mjs`), remote `release.sh` (receive, pull, migrate, up, smoke, promote, restore, seed-admin, gen-admin-key...), `.env.example`, `.env.cloudflared.example` |
| `scripts/` | PowerShell 7 quality gate (`verify.ps1`), `lib/compose-rules.ps1` (memory budget, variable classification, isolation), `checks/` (coverage, contract), deploy and db helpers, Pester tests in `scripts/tests/` with compose samples |
| `tests/` | `Portfolio.UnitTests`, `Portfolio.IntegrationTests` (`Support/` fixtures, `Admin/Api/AdminApiHost.cs` host model), `e2e` (Playwright specs + support), `coverlet.runsettings` (only listed in this run) |
| `.github/` | workflows (ci, test, deploy, rollback), dependabot, CODEOWNERS, cloudflared install action |
| `extras/odoo-school` | unrelated Odoo CI file kept for reference |

## File Classification

- Endpoint modules: `Endpoints/*.cs`, `Admin/AdminAuthEndpoints.cs`. Middleware: `Http/*Middleware.cs`. Endpoint filter: `AdminRequestFilter`. Ports: `I*.cs` in Application. Adapters: Infrastructure. Entities: Domain. Model configuration: `Infrastructure/<Area>/*ModelConfiguration.cs`, one per area, loaded by `PortfolioDbContext` (a `MediaModelConfiguration` would be the next one). Migrations: `Persistence/Migrations/` (excluded from coverage).
- Registration per area: `AddPortfolioContact(...)`, `AddPortfolioCv(...)`, `AdminRegistration`; a new area adds `AddPortfolioXxx(...)` and `builder.Services.AddSingleton<IEndpointModule, XxxEndpoints>()` inside the admin block of `Program.cs`.
- UI tests live under `src/__tests__/<unit-or-feature>/` (web by Unit: u1, u2, u3-pages; admin by feature: auth, shell, inbox, i18n, theme, lib, components).
- Backend tests mirror areas: `Admin/{Application,Domain,Api,Persistence}`, `Api`, `Content`, `Contact`, `Inbox`, `PublicSite`, `Persistence`, `DbTools`.
- E2E specs are named `<area>-<unit>-<topic>.spec.ts` (`admin-u4-shell.spec.ts`); helpers in `tests/e2e/support`.

## Code Patterns

- Endpoint module pattern: `IEndpointModule.Map(IEndpointRouteBuilder)`, registered as singletons and mapped in a loop; admin modules registered only when the login is enabled (or while generating the OpenAPI document). Admin endpoints call `endpoints.MapAdminGroup()` and declare `.Produces(...)` for 401/403/404/413/500/503 through a `Change(...)` helper; operation ids are camelCase verbs (`getPublicProject`, `listPublicProjects`).
- One error writer (`ProblemWriter` / `AdminProblem`) and one error handler middleware; endpoints attach a fixed `RequestEvent` code for the request log.
- Start-up validation records (`ApiSettings.Load`, `AdminAuthSettings.Load`, `TurnstileSettings.Load`, `ContactSettings.Load`) taking a `Func<string,string?>` reader and `isProduction`, returning problems that name variables only; secrets are redacted in `ToString`; a `Disabled` form is used for the OpenAPI generation branch. A storage settings record would follow this.
- Domain entities with private setters, `Create(...)` factories (`Project.Create(ProjectDraft)`) and validation exceptions; entities derive `Entity` and implement `IAuditable` (and `ISoftDeletable` for posts and projects); known-value string columns guarded by a `...Types.All` list. `CoverMediaId` / `AvatarMediaId` are `Guid?` with `private set` and no mutation method.
- Persistence per area: `ApplyXModel(modelBuilder)` extension called from `OnModelCreating`; snake_case table names set with `ToTable`; keys are GUID v7 assigned by the app; the three media references are plain columns (`ContentModelConfiguration.cs` lines 36, 93, 107), no `HasOne`.
- Security: tokens stored only as hashes; no free text in audit rows; the client address stays in memory.
- Static security header sets per tier; web CSP built per request in `contentSecurityPolicy()` with a nonce (`img-src 'self' data:` at line 44).
- Compose pattern: fixed IPs for services that need them (cloudflared 172.30.0.10 trusted proxy, api .11, migrator .12, db-isolation-check .13), `mem_limit`, `cpus`, `logging: *logging`, `read_only: true`, `restart`, healthchecks `interval >= 30s`; env `${NAME:?set NAME}` for required and `${NAME:-}` for optional; secrets only into the services named in `SecretVariables`.
- Web: feature flags read from the environment at call time (`features()`); navigation list assembled in `navItems(locale)`; pages translate through `translator(locale)`; language is decided by path prefix (`/vi`); images are plain `<img>` (`MediaPlaceholder` has `eslint-disable @next/next/no-img-element`) with fixed 640x360 to avoid layout shift.
- Admin: pages mounted as routes inside `AdminShell` behind `RequireSession`; strings via `useI18n().t(key)` with keys in `messages.ts` (vi and en must have the same keys, checked by an i18n test); API calls through wrappers returning discriminated result unions (`ApiResult<T>`); `ToastProvider` wraps the app.
- Comments explain "why" in sentences and cite BR/NFR ids; files use file-scoped namespaces and `.editorconfig` style enforced in build.
